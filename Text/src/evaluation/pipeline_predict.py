"""
WiQaya - Interactive Pipeline Prediction
==========================================
Runs Arabic text through the two-model pipeline in the terminal.

Pipeline:
    text → [Level Model] → if not safe → [Type Model] → type

Type any Arabic sentence and see:
- Severity level (safe / low / medium / high)
- Content type (Violence / Harassment / Hate / Sexual / Selfharm)
- Confidence scores with visual bars for each class

Usage:
    PYTHONIOENCODING=utf-8 python src/evaluation/pipeline_predict.py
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
# ==============================================

CONFIG = {
    "level_model_path": "models/level-model/final",
    "type_model_path":  "models/type-model/final",
    "level_labels": ["safe", "low", "medium", "high"],
    "type_labels":  ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
    "max_length": 128,

    # Safe fallback — prevents misclassifying uncertain predictions as harmful
    "min_harmful_confidence": 0.65,   # max single harmful class must exceed this
    "harmful_threshold": 0.70,        # sum of (low+medium+high) must exceed this
}

# ==============================================
# MODEL LOADING
# ==============================================

def load_model(model_path, label_name):
    """Load a single model and its tokenizer from disk."""
    print(f"Loading {label_name} model from: {model_path}")
    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForSequenceClassification.from_pretrained(model_path)
    model.eval()   # disable dropout for inference
    if torch.cuda.is_available():
        model = model.cuda()
    return tokenizer, model

# ==============================================
# PREDICTION
# ==============================================

def predict_level(text, tokenizer, model):
    """
    Predict the severity level of the input text.
    Returns: predicted label + probabilities for all 4 classes.

    Safe fallback is applied when the model is uncertain —
    better to under-flag than to falsely classify safe text as harmful.
    """
    inputs = tokenizer(text, return_tensors="pt", padding=True, truncation=True, max_length=CONFIG["max_length"])
    if torch.cuda.is_available():
        inputs = {k: v.cuda() for k, v in inputs.items()}

    with torch.no_grad():
        logits = model(**inputs).logits

    # Softmax converts raw scores into probabilities that sum to 1
    probs = torch.softmax(logits, dim=-1)[0].cpu().tolist()

    labels = CONFIG["level_labels"]
    result = {label: probs[i] for i, label in enumerate(labels)}

    harmful_probs = [probs[1], probs[2], probs[3]]   # low, medium, high
    max_harmful = max(harmful_probs)
    combined_harmful = sum(harmful_probs)
    predicted_label = labels[probs.index(max(probs))]

    # Apply safe fallback if model confidence is too low
    if predicted_label != "safe":
        if max_harmful < CONFIG["min_harmful_confidence"]:
            predicted_label = "safe"
        elif combined_harmful < CONFIG["harmful_threshold"]:
            predicted_label = "safe"

    return predicted_label, result


def predict_type(text, tokenizer, model):
    """
    Predict the content type of harmful text.
    Returns: top predicted type + probabilities for all 5 types.
    """
    inputs = tokenizer(text, return_tensors="pt", padding=True, truncation=True, max_length=CONFIG["max_length"])
    if torch.cuda.is_available():
        inputs = {k: v.cuda() for k, v in inputs.items()}

    with torch.no_grad():
        logits = model(**inputs).logits

    probs = torch.softmax(logits, dim=-1)[0].cpu().tolist()
    labels = CONFIG["type_labels"]
    result = {label: probs[i] for i, label in enumerate(labels)}
    predicted_label = labels[probs.index(max(probs))]
    return predicted_label, result


def run_pipeline(text, level_tokenizer, level_model, type_tokenizer, type_model):
    """
    Full two-model pipeline:
    1. Run level model on the text
    2. If safe → stop (no need to classify type)
    3. If harmful → run type model to identify what kind of harm
    """
    level, level_probs = predict_level(text, level_tokenizer, level_model)

    # Gate: skip the type model entirely for safe content
    if level == "safe":
        return {
            "level": "safe",
            "type": None,
            "level_probs": level_probs,
            "type_probs": None,
        }

    content_type, type_probs = predict_type(text, type_tokenizer, type_model)
    return {
        "level": level,
        "type": content_type,
        "level_probs": level_probs,
        "type_probs": type_probs,
    }

# ==============================================
# DISPLAY
# ==============================================

# Color codes for terminal output — makes severity level visually clear
LEVEL_COLOR = {
    "safe":   "\033[92m",   # green
    "low":    "\033[93m",   # yellow
    "medium": "\033[33m",   # orange
    "high":   "\033[91m",   # red
}
RESET = "\033[0m"


def display_result(text, result):
    """Print the pipeline result with colored labels and probability bars."""
    level = result["level"]
    color = LEVEL_COLOR.get(level, "")

    print("\n" + "=" * 50)
    print(f"  Text  : {text}")
    print(f"  Level : {color}{level.upper()}{RESET}")
    if result["type"]:
        print(f"  Type  : {result['type']}")

    # Visual probability bars — each █ represents 5%
    print("\n  Level probabilities:")
    for label, prob in result["level_probs"].items():
        bar = "█" * int(prob * 20)
        print(f"    {label:>8}: {bar:<20} {prob:.1%}")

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
    project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    os.chdir(project_root)

    print("=" * 50)
    print("WiQaya - Pipeline Prediction")
    print("=" * 50)

    # Load both models into memory before starting the loop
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
