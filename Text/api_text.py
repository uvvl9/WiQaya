"""
WiQaya - Text Analysis API
===========================
FastAPI server that exposes the two-model pipeline as HTTP endpoints.

SYSTEM ARCHITECTURE:
    n8n (automation) → POST /analyze (Arabic tweet) → this API → Supabase (results)

TWO-MODEL PIPELINE — WHY TWO MODELS INSTEAD OF ONE?
    A single model doing both severity and type classification would struggle because:
      - Level classification is about intensity (how harmful?)
      - Type classification is about category (what kind of harm?)
    These are different tasks with different training data. Separating them gives
    better accuracy on each and lets us skip the type model entirely for safe content.

    text → [Level Model: safe/low/medium/high]
              ↓ (if not safe)
           [Type Model: Violence/Harassment/Hate/Sexual/Selfharm]

MODELS:
    Both are fine-tuned versions of MARBERT (UBC-NLP/MARBERT),
    a BERT model pre-trained on 1 billion Arabic tweets. This makes it
    naturally suited for informal Arabic and Saudi dialect content.

ENDPOINTS:
    GET  /health   - check if API is running and models are loaded
    POST /analyze  - analyze a single text
    POST /batch    - analyze up to 100 texts at once

Usage:
    python api_text.py
"""

import os
os.environ["TRANSFORMERS_NO_ADVISORY_WARNINGS"] = "1"
import warnings
import logging
warnings.filterwarnings("ignore")
logging.disable(logging.WARNING)

import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import uvicorn

# ==============================================
# CONFIGURATION
# All tunable settings in one place — no magic numbers scattered in the code
# ==============================================

CONFIG = {
    # Paths to the two fine-tuned MARBERT models saved after training
    "level_model_path": "models/level-model/final",
    "type_model_path":  "models/type-model/final",

    # Level model: 4-class classifier — ordered by severity
    "level_labels": ["safe", "low", "medium", "high"],

    # Type model: 5-class classifier — identifies what kind of harm
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],

    # Max tokens per input — 128 is enough for tweets and short posts
    "max_length": 128,

    # SAFE FALLBACK THRESHOLDS
    # These prevent misclassifying uncertain predictions as harmful.
    # The model must clear BOTH thresholds to label something as harmful:
    "min_harmful_confidence": 0.65,   # the top harmful class must score above 65%
    "harmful_threshold": 0.70,        # combined (low+medium+high) must exceed 70%
    # If either threshold fails → predict "safe" instead (conservative approach)

    # TYPE THRESHOLD
    # A post can belong to multiple harm types (e.g. Violence + Hate).
    # We include a type in the result if its probability exceeds 20%.
    "type_threshold": 0.20,

    "host": "0.0.0.0",
    "port": 8000,
}

# ==============================================
# GLOBALS — models loaded once at startup
# Loading takes ~10–30 seconds. We do it once at server start so that
# every subsequent API request gets near-instant inference.
# ==============================================

level_tokenizer = None
level_model = None
type_tokenizer = None
type_model = None

# ==============================================
# MODEL LOADING
# ==============================================

def get_project_root():
    """Return the Text/ directory — where models/ and data/ live."""
    return os.path.dirname(os.path.abspath(__file__))


def load_models():
    """
    Load both fine-tuned MARBERT models into memory (GPU if available).
    Called once at server startup via FastAPI's @app.on_event("startup").

    GPU vs CPU:
        - GPU: inference takes ~10–50ms per request
        - CPU: inference takes ~500ms–2s per request
    """
    global level_tokenizer, level_model, type_tokenizer, type_model

    project_root = get_project_root()
    level_path = os.path.join(project_root, CONFIG["level_model_path"])
    type_path  = os.path.join(project_root, CONFIG["type_model_path"])

    if not os.path.exists(level_path):
        raise RuntimeError(f"Level model not found at: {level_path}")
    if not os.path.exists(type_path):
        raise RuntimeError(f"Type model not found at: {type_path}")

    print(f"Loading level model from: {level_path}")
    level_tokenizer = AutoTokenizer.from_pretrained(level_path)
    level_model = AutoModelForSequenceClassification.from_pretrained(level_path)
    level_model.eval()   # eval() disables dropout — needed for deterministic inference

    print(f"Loading type model from: {type_path}")
    type_tokenizer = AutoTokenizer.from_pretrained(type_path)
    type_model = AutoModelForSequenceClassification.from_pretrained(type_path)
    type_model.eval()

    # Move models to GPU if available — significantly faster inference
    if torch.cuda.is_available():
        level_model.cuda()
        type_model.cuda()
        print(f"Running on GPU: {torch.cuda.get_device_name(0)}")
    else:
        print("Running on CPU")

# ==============================================
# PREDICTION
# Core inference logic for both models
# ==============================================

def predict_level(text: str):
    """
    Run Arabic text through the level model to determine severity.
    Returns: predicted label ('safe'/'low'/'medium'/'high') + all class probabilities.

    SAFE FALLBACK LOGIC:
    Even if the model's top prediction is a harmful class, we override it to 'safe'
    if the model isn't confident enough. This conservative approach means we'd
    rather under-flag than falsely label innocent content as harmful.
    Two conditions must both pass for a 'harmful' prediction to stick:
      1. The top harmful class must score >= min_harmful_confidence (0.65)
      2. Combined harmful probability must exceed harmful_threshold (0.70)
    """
    inputs = level_tokenizer(
        text, return_tensors="pt", padding=True,
        truncation=True, max_length=CONFIG["max_length"]
    )
    # Move input tensors to the same device as the model (GPU or CPU)
    if torch.cuda.is_available():
        inputs = {k: v.cuda() for k, v in inputs.items()}

    with torch.no_grad():   # disable gradient tracking — not needed for inference
        logits = level_model(**inputs).logits

    # Softmax converts raw model scores (logits) into probabilities that sum to 1
    probs = torch.softmax(logits, dim=-1)[0].cpu().tolist()

    labels = CONFIG["level_labels"]
    label_probs = {label: round(probs[i], 4) for i, label in enumerate(labels)}

    # Apply the two-threshold safe fallback
    harmful_probs = [probs[1], probs[2], probs[3]]   # indices for low, medium, high
    max_harmful = max(harmful_probs)
    combined_harmful = sum(harmful_probs)
    predicted = labels[probs.index(max(probs))]   # argmax — pick highest probability class

    if predicted != "safe":
        if max_harmful < CONFIG["min_harmful_confidence"]:
            predicted = "safe"   # top harmful class not confident enough
        elif combined_harmful < CONFIG["harmful_threshold"]:
            predicted = "safe"   # overall harmful signal too weak

    return predicted, label_probs


def predict_type(text: str):
    """
    Run harmful text through the type model to identify the kind of harm.
    Returns: list of harm types + all class probabilities.

    MULTI-LABEL DESIGN:
    A single post can contain multiple types of harm (e.g. Violence + Harassment).
    Instead of picking just one winner, we include every type that exceeds the 20%
    threshold. If none do, we fall back to the top-scoring type.
    """
    inputs = type_tokenizer(
        text, return_tensors="pt", padding=True,
        truncation=True, max_length=CONFIG["max_length"]
    )
    if torch.cuda.is_available():
        inputs = {k: v.cuda() for k, v in inputs.items()}

    with torch.no_grad():
        logits = type_model(**inputs).logits

    probs = torch.softmax(logits, dim=-1)[0].cpu().tolist()
    labels = CONFIG["type_labels"]
    label_probs = {label: round(probs[i], 4) for i, label in enumerate(labels)}

    # Include all types above the threshold — a post can be multiple types at once
    types = [label for label, prob in label_probs.items() if prob >= CONFIG["type_threshold"]]

    # Guarantee at least one type is returned even if nothing clears the threshold
    if not types:
        types = [labels[probs.index(max(probs))]]

    return types, label_probs


def analyze_text(text: str):
    """
    Full two-model pipeline: level first, then type only if harmful.

    PIPELINE GATE:
    We skip the type model entirely for safe content. This saves computation
    and avoids noise — there's no meaningful "type" for content that isn't harmful.

    SEVERITY UPGRADE:
    If the level model says 'low' but the type model detects Sexual or Selfharm,
    we upgrade to 'medium'. These categories are serious enough that 'low' would
    be misleading even at borderline confidence.
    """
    level, level_probs = predict_level(text)

    # Pipeline gate: stop here for safe content — no type classification needed
    if level == "safe":
        return {
            "level": "safe",
            "types": [],
            "level_probs": level_probs,
            "type_probs": None,    # None signals that type model was not run
        }

    types, type_probs = predict_type(text)

    # Upgrade 'low' severity if type model detects high-stakes categories
    high_severity_types = {"Sexual", "Selfharm"}
    if level == "low" and any(t in high_severity_types for t in types):
        level = "medium"   # these categories warrant at minimum 'medium' severity

    return {
        "level": level,
        "types": types,
        "level_probs": level_probs,
        "type_probs": type_probs,
    }

# ==============================================
# FASTAPI APP
# FastAPI chosen over Flask for automatic request/response validation (Pydantic),
# auto-generated API docs at /docs, and async support for high concurrency.
# ==============================================

app = FastAPI(
    title="WiQaya Text API",
    description="Arabic harmful content detection — level + type classification",
    version="2.0.0"
)


@app.on_event("startup")
def startup_event():
    """Load both models into GPU memory when the server starts."""
    load_models()
    print("\nWiQaya Text API is ready.\n")


# Pydantic models define and validate the shape of request bodies automatically.
# FastAPI rejects malformed requests before they even reach our code.
class AnalyzeRequest(BaseModel):
    text: str


class BatchRequest(BaseModel):
    texts: list[str]


@app.get("/health")
def health():
    """Quick check that the server is running and models are loaded."""
    return {"status": "ok", "models_loaded": level_model is not None}


@app.post("/analyze")
def analyze(request: AnalyzeRequest):
    """
    Analyze a single Arabic text through the full two-model pipeline.
    Returns: level (safe/low/medium/high), types (list), and all probabilities.

    n8n calls this endpoint for each tweet collected from X (Twitter).
    """
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    return analyze_text(request.text.strip())


@app.post("/batch")
def batch(request: BatchRequest):
    """
    Analyze multiple texts in one request — up to 100 at once.
    Used by n8n when processing a batch of tweets from a scheduled collection run.
    Runs each text sequentially through the pipeline (no parallelism needed at this scale).
    """
    if not request.texts:
        raise HTTPException(status_code=400, detail="texts list cannot be empty")
    if len(request.texts) > 100:
        raise HTTPException(status_code=400, detail="Maximum 100 texts per batch")
    return {"results": [analyze_text(t.strip()) for t in request.texts if t.strip()]}


@app.get("/")
def root():
    """API index — lists all available endpoints."""
    return {
        "name": "WiQaya Text API",
        "version": "2.0.0",
        "endpoints": {
            "GET  /health":  "Health check",
            "POST /analyze": "Analyze a single text — body: { text: string }",
            "POST /batch":   "Analyze multiple texts — body: { texts: [string] }",
        }
    }


# ==============================================
# ENTRY POINT
# reload=False — models are too large to reload on every code change
# ==============================================

if __name__ == "__main__":
    uvicorn.run("api_text:app", host=CONFIG["host"], port=CONFIG["port"], reload=False)
