"""
WiQaya - Text Analysis API
===========================
FastAPI server that exposes the two-model pipeline as HTTP endpoints.

Pipeline:
    text → [Level Model] → if not safe → [Type Model] → types

Both models are loaded once at startup and stay in GPU memory for fast inference.
n8n sends tweets here and gets back level + types to store in Supabase.

Endpoints:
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
# ==============================================

CONFIG = {
    # Paths to the two trained models
    "level_model_path": "models/level-model/final",
    "type_model_path":  "models/type-model/final",

    # Level model outputs one of these 4 labels
    "level_labels": ["safe", "low", "medium", "high"],

    # Type model outputs one or more of these 5 labels
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],

    "max_length": 128,

    # Safe fallback: even if model predicts harmful, force safe if confidence is too low
    "min_harmful_confidence": 0.65,   # max single harmful class must exceed this
    "harmful_threshold": 0.70,        # sum of (low+medium+high) must exceed this

    # Multi-type threshold: include a type in results if its probability exceeds 20%
    "type_threshold": 0.20,

    "host": "0.0.0.0",
    "port": 8000,
}

# ==============================================
# GLOBALS — models loaded once at startup
# ==============================================

level_tokenizer = None
level_model = None
type_tokenizer = None
type_model = None

# ==============================================
# MODEL LOADING
# ==============================================

def get_project_root():
    return os.path.dirname(os.path.abspath(__file__))


def load_models():
    """Load both models into memory (GPU if available) at server startup."""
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
    level_model.eval()   # disable dropout for inference

    print(f"Loading type model from: {type_path}")
    type_tokenizer = AutoTokenizer.from_pretrained(type_path)
    type_model = AutoModelForSequenceClassification.from_pretrained(type_path)
    type_model.eval()

    if torch.cuda.is_available():
        level_model.cuda()
        type_model.cuda()
        print(f"Running on GPU: {torch.cuda.get_device_name(0)}")
    else:
        print("Running on CPU")

# ==============================================
# PREDICTION
# ==============================================

def predict_level(text: str):
    """
    Run text through the level model.
    Returns the predicted severity label and all class probabilities.
    Safe fallback kicks in if the model is not confident enough.
    """
    inputs = level_tokenizer(
        text, return_tensors="pt", padding=True,
        truncation=True, max_length=CONFIG["max_length"]
    )
    if torch.cuda.is_available():
        inputs = {k: v.cuda() for k, v in inputs.items()}

    with torch.no_grad():   # no gradient computation needed during inference
        logits = level_model(**inputs).logits

    # Convert raw logits to probabilities using softmax
    probs = torch.softmax(logits, dim=-1)[0].cpu().tolist()

    labels = CONFIG["level_labels"]
    label_probs = {label: round(probs[i], 4) for i, label in enumerate(labels)}

    # Safe fallback: double-check confidence before calling something harmful
    harmful_probs = [probs[1], probs[2], probs[3]]   # low, medium, high
    max_harmful = max(harmful_probs)
    combined_harmful = sum(harmful_probs)
    predicted = labels[probs.index(max(probs))]

    if predicted != "safe":
        if max_harmful < CONFIG["min_harmful_confidence"]:
            predicted = "safe"   # not confident enough in any single harmful class
        elif combined_harmful < CONFIG["harmful_threshold"]:
            predicted = "safe"   # combined harmful probability is too low

    return predicted, label_probs


def predict_type(text: str):
    """
    Run text through the type model.
    Returns all types whose probability exceeds the 20% threshold (multi-label).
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

    # Include all types above threshold — a post can be Violence + Harassment at once
    types = [label for label, prob in label_probs.items() if prob >= CONFIG["type_threshold"]]

    # Always return at least the top type
    if not types:
        types = [labels[probs.index(max(probs))]]

    return types, label_probs


def analyze_text(text: str):
    """
    Full pipeline: level first, then type only if not safe.
    This avoids running the type model on safe content.
    """
    level, level_probs = predict_level(text)

    # Pipeline gate: skip type model entirely for safe content
    if level == "safe":
        return {
            "level": "safe",
            "types": [],
            "level_probs": level_probs,
            "type_probs": None,
        }

    types, type_probs = predict_type(text)

    # Upgrade level if type model detects high-severity categories at low confidence
    # Sexual and Selfharm content classified as "low" is bumped to "medium"
    high_severity_types = {"Sexual", "Selfharm"}
    if level == "low" and any(t in high_severity_types for t in types):
        level = "medium"

    return {
        "level": level,
        "types": types,
        "level_probs": level_probs,
        "type_probs": type_probs,
    }

# ==============================================
# FASTAPI APP
# ==============================================

app = FastAPI(
    title="WiQaya Text API",
    description="Arabic harmful content detection — level + type classification",
    version="2.0.0"
)


@app.on_event("startup")
def startup_event():
    """Load both models when the server starts."""
    load_models()
    print("\nWiQaya Text API is ready.\n")


# Request/response schemas — FastAPI validates these automatically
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
    Analyze a single Arabic text.
    Returns: level (safe/low/medium/high), types (list), and all probabilities.
    """
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    return analyze_text(request.text.strip())


@app.post("/batch")
def batch(request: BatchRequest):
    """
    Analyze multiple texts in one request (up to 100).
    Used by n8n to process multiple tweets at once.
    """
    if not request.texts:
        raise HTTPException(status_code=400, detail="texts list cannot be empty")
    if len(request.texts) > 100:
        raise HTTPException(status_code=400, detail="Maximum 100 texts per batch")
    return {"results": [analyze_text(t.strip()) for t in request.texts if t.strip()]}


@app.get("/")
def root():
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
# ==============================================

if __name__ == "__main__":
    uvicorn.run("api_text:app", host=CONFIG["host"], port=CONFIG["port"], reload=False)
