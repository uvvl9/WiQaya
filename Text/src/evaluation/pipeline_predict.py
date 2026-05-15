"""
WiQaya - Interactive Pipeline Prediction
==========================================
Terminal tool for testing the full two-model text pipeline without running the API server.

PURPOSE:
    Lets you type any Arabic sentence and immediately see how both models classify it.
    Used during development to verify model behavior and during demos to show the
    pipeline in action with real examples.

TWO-MODEL PIPELINE (same logic as api_text.py):
    text → [Level Model] → if not safe → [Type Model] → type

    Level Model: determines severity (safe / low / medium / high)
    Type  Model: determines category  (Violence / Harassment / Hate / Sexual / Selfharm)

WHAT YOU SEE:
    - Severity level (color-coded: green=safe, yellow=low, orange=medium, red=high)
    - Content type (if harmful)
    - Probability bars for all classes — shows model confidence visually

Usage:
    PYTHONIOENCODING=utf-8 python src/evaluation/pipeline_predict.py
    (PYTHONIOENCODING=utf-8 ensures Arabic text displays correctly in the terminal)
"""

import os
os.environ["TRANSFORMERS_NO_ADVISORY_WARNINGS"] = "1"
import warnings
import logging
warnings.filterwarnings("ignore")
logging.disable(logging.WARNING)

import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification

# ==============================================
# CONFIGURATION
# Mirrors api_text.py — same model paths, labels, and thresholds
# ==============================================

CONFIG = {
    "level_model_path": "models/level-model/final",
    "type_model_path":  "models/type-model/final",
    "level_labels": ["safe", "low", "medium", "high"],
    "type_labels":  ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
    "max_length": 128,

    # SAFE FALLBACK THRESHOLDS
    # The model must be confident enough before we label something as harmful.
    # Both thresholds must pass — either one failing → defaults to "safe".
    "min_harmful_confidence": 0.65,   # top harmful class must score above 65%
    "harmful_threshold": 0.70,        # combined (low+medium+high) must exceed 70%
}

# ==============================================
# MODEL LOADING
# ==============================================

def load_model(model_path, label_name):
    """
    Load a single fine-tuned MARBERT model and its tokenizer from disk.
    model.eval() puts the model in inference mode — disables dropout layers
    so we get deterministic, reproducible predictions.
    """
    print(f"Loading {label_name} model from: {model_path}")
    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForSequenceClassification.from_pretrained(model_path)
    model.eval()   # inference mode — no dropout, deterministic output
    if torch.cuda.is_available():
        model = model.cuda()   # move weights to GPU for faster inference
    return tokenizer, model

# ==============================================
# PREDICTION
# ==============================================

def predict_level(text, tokenizer, model):
    """
    Predict the severity level of the input Arabic text.
    Returns: predicted label + probabilities for all 4 classes.

    SAFE FALLBACK:
    We apply two confidence thresholds before accepting a 'harmful' prediction.
    This is a conservative design choice — it's better to occasionally miss
    a harmful post than to falsely flag innocent content.
    """
    inputs = tokenizer(text, return_tensors="pt", padding=True, truncation=True, max_length=CONFIG["max_length"])
    if torch.cuda.is_available():
        inputs = {k: v.cuda() for k, v in inputs.items()}

    with torch.no_grad():   # no gradients needed during inference
        logits = model(**inputs).logits

    # Softmax converts raw model scores into probabilities that sum to 1.
    # Each probability = model's confidence that the text belongs to that class.
    probs = torch.softmax(logits, dim=-1)[0].cpu().tolist()

    labels = CONFIG["level_labels"]
    result = {label: probs[i] for i, label in enumerate(labels)}

    harmful_probs = [probs[1], probs[2], probs[3]]   # low, medium, high (indices 1–3)
    max_harmful = max(harmful_probs)
    combined_harmful = sum(harmful_probs)
    predicted_label = labels[probs.index(max(probs))]   # argmax — highest probability wins

    # Override to "safe" if the model's harmful prediction isn't confident enough
    if predicted_label != "safe":
        if max_harmful < CONFIG["min_harmful_confidence"]:
            predicted_label = "safe"   # no single harmful class is confident enough
        elif combined_harmful < CONFIG["harmful_threshold"]:
            predicted_label = "safe"   # overall harmful signal is too weak

    return predicted_label, result


def predict_type(text, tokenizer, model):
    """
    Predict the content type of harmful text.
    Returns: top predicted type + probabilities for all 5 categories.

    NOTE: Unlike the API (which supports multi-label), this script returns
    only the single top type to keep terminal output clean during demos.
    """
    inputs = tokenizer(text, return_tensors="pt", padding=True, truncation=True, max_length=CONFIG["max_length"])
    if torch.cuda.is_available():
        inputs = {k: v.cuda() for k, v in inputs.items()}

    with torch.no_grad():
        logits = model(**inputs).logits

    probs = torch.softmax(logits, dim=-1)[0].cpu().tolist()
    labels = CONFIG["type_labels"]
    result = {label: probs[i] for i, label in enumerate(labels)}
    predicted_label = labels[probs.index(max(probs))]   # single top type for display
    return predicted_label, result


def run_pipeline(text, level_tokenizer, level_model, type_tokenizer, type_model):
    """
    Full two-model pipeline:
      Step 1 — Run the level model to determine severity.
      Step 2 — If the text is safe, stop here (type classification is irrelevant).
      Step 3 — If harmful, run the type model to identify what kind of harm.

    This sequential gate design means we only pay the cost of the type model
    when we actually need it (i.e., for non-safe content).
    """
    level, level_probs = predict_level(text, level_tokenizer, level_model)

    # PIPELINE GATE: skip type model entirely for safe content
    if level == "safe":
        return {
            "level": "safe",
            "type": None,          # no type — content is safe
            "level_probs": level_probs,
            "type_probs": None,    # None indicates type model was not run
        }

    # Only runs for harmful content (low / medium / high)
    content_type, type_probs = predict_type(text, type_tokenizer, type_model)
    return {
        "level": level,
        "type": content_type,
        "level_probs": level_probs,
        "type_probs": type_probs,
    }

# ==============================================
# DISPLAY — terminal visualization
# ==============================================

# ANSI color codes to make severity level visually obvious in the terminal
LEVEL_COLOR = {
    "safe":   "\033[92m",   # bright green
    "low":    "\033[93m",   # bright yellow
    "medium": "\033[33m",   # orange
    "high":   "\033[91m",   # bright red
}
RESET = "\033[0m"   # reset to default terminal color


def display_result(text, result):
    """
    Print the pipeline result with colored severity label and probability bars.

    The probability bars give an intuitive sense of model confidence:
    each █ block represents 5% probability, so a full bar = 100% certainty.
    This makes it easy to see at a glance whether the model is confident
    or sitting on the fence between two classes.
    """
    level = result["level"]
    color = LEVEL_COLOR.get(level, "")

    print("\n" + "=" * 50)
    print(f"  Text  : {text}")
    print(f"  Level : {color}{level.upper()}{RESET}")   # colored severity label
    if result["type"]:
        print(f"  Type  : {result['type']}")

    # Visual probability bars — each █ = 5% (20 blocks max = 100%)
    print("\n  Level probabilities:")
    for label, prob in result["level_probs"].items():
        bar = "█" * int(prob * 20)
        print(f"    {label:>8}: {bar:<20} {prob:.1%}")

    # Type probabilities only shown if type model was actually run
    if result["type_probs"]:
        print("\n  Type probabilities:")
        for label, prob in result["type_probs"].items():
            bar = "█" * int(prob * 20)
            print(f"    {label:>12}: {bar:<20} {prob:.1%}")
    print("=" * 50)

# ==============================================
# MAIN — interactive loop
# ==============================================

def main():
    # Navigate to Text/ directory so relative paths (models/, data/) work correctly
    project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    os.chdir(project_root)

    print("=" * 50)
    print("WiQaya - Pipeline Prediction")
    print("=" * 50)

    # Load both models into memory before entering the interactive loop.
    # This takes a few seconds but means every subsequent prediction is instant.
    level_tokenizer, level_model = load_model(CONFIG["level_model_path"], "Level")
    type_tokenizer, type_model   = load_model(CONFIG["type_model_path"],  "Type")

    print("\nModels loaded. Type Arabic text to analyze.")
    print("Type 'quit' or press Ctrl+C to exit.\n")

    while True:
        try:
            text = input(">>> ").strip()
        except (KeyboardInterrupt, EOFError):
            print("\nGoodbye.")
            break

        if not text:
            continue
        if text.lower() in ("quit", "exit", "q"):
            print("Goodbye.")
            break

        result = run_pipeline(text, level_tokenizer, level_model, type_tokenizer, type_model)
        display_result(text, result)


if __name__ == "__main__":
    main()
