"""
WiQaya Text Model - Prediction Script
======================================
Test the fine-tuned model with custom text input.

Usage:
    python src/evaluation/predict.py

Author: WiQaya Project
"""

import os
import sys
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
    "model_path": "models/marbert-finetuned/final",
    "labels": ["safe", "low", "medium", "high"],
    "max_length": 128,

    # === SAFE FALLBACK SETTINGS ===

    # Method 1: Model-based - confidence threshold
    # If the max harmful class probability is below this, classify as safe
    # (58% on safe text = uncertain, 80%+ on harmful text = confident)
    "min_harmful_confidence": 0.65,

    # Method 2: Model-based - combined harmful probability
    # If sum of (low + medium + high) is below this, classify as safe
    "harmful_threshold": 0.70,
}

# Label descriptions for output
LABEL_INFO = {
    "safe": "Safe - Normal content",
    "low": "Low Risk - Mildly offensive",
    "medium": "Medium Risk - Clearly harmful",
    "high": "High Risk - Severe, requires attention"
}

# ==============================================
# HELPER FUNCTIONS
# ==============================================

def get_project_root():
    """Get the project root directory."""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(os.path.dirname(current_dir))
    return project_root


def load_model(model_path):
    """Load the fine-tuned model and tokenizer."""
    print(f"Loading model from: {model_path}")

    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForSequenceClassification.from_pretrained(model_path)

    # Move to GPU if available
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device)
    model.eval()

    print(f"Model loaded on: {device}")
    if torch.cuda.is_available():
        print(f"GPU: {torch.cuda.get_device_name(0)}")

    return model, tokenizer, device


def predict(text, model, tokenizer, device, labels):
    """Predict the label for a given text with safe fallback."""

    # Tokenize
    inputs = tokenizer(
        text,
        return_tensors="pt",
        padding=True,
        truncation=True,
        max_length=CONFIG["max_length"]
    )

    # Move to device
    inputs = {k: v.to(device) for k, v in inputs.items()}

    # Predict
    with torch.no_grad():
        outputs = model(**inputs)
        probabilities = torch.nn.functional.softmax(outputs.logits, dim=-1)
        predicted_class = torch.argmax(probabilities, dim=-1).item()
        confidence = probabilities[0][predicted_class].item()

    predicted_label = labels[predicted_class]
    all_scores = {label: probabilities[0][i].item() for i, label in enumerate(labels)}
    fallback_reason = None

    # === SAFE FALLBACK ===
    # If the model predicts a harmful class, apply two checks:
    if predicted_label in ["low", "medium", "high"]:

        harmful_scores = {k: v for k, v in all_scores.items() if k != "safe"}
        max_harmful_prob = max(harmful_scores.values())
        total_harmful_prob = sum(harmful_scores.values())

        # Method 1: Model-based - single class confidence check
        # If the top harmful class isn't confident enough, it's probably not harmful
        if max_harmful_prob < CONFIG["min_harmful_confidence"]:
            predicted_label = "safe"
            confidence = all_scores["safe"]
            fallback_reason = f"Fallback: max harmful prob ({max_harmful_prob:.2%}) < threshold ({CONFIG['min_harmful_confidence']:.0%})"

        # Method 2: Model-based - combined harmful probability check
        # If total harmful probability is low, the model is uncertain → safe
        elif total_harmful_prob < CONFIG["harmful_threshold"]:
            predicted_label = "safe"
            confidence = 1.0 - total_harmful_prob
            fallback_reason = f"Fallback: total harmful prob ({total_harmful_prob:.2%}) < threshold ({CONFIG['harmful_threshold']:.0%})"

    return {
        "label": predicted_label,
        "confidence": confidence,
        "all_scores": all_scores,
        "fallback_reason": fallback_reason,
    }


def print_result(text, result):
    """Print prediction result in a formatted way."""
    print("\n" + "=" * 50)
    print(f"Text: {text}")
    print("-" * 50)
    print(f"Prediction: {result['label'].upper()}")
    print(f"Confidence: {result['confidence']:.2%}")
    print(f"Description: {LABEL_INFO[result['label']]}")
    if result.get("fallback_reason"):
        print(f">> {result['fallback_reason']}")
    print("-" * 50)
    print("All scores:")
    for label, score in result["all_scores"].items():
        bar = "█" * int(score * 20)
        print(f"  {label:8} : {bar} {score:.2%}")
    print("=" * 50)


def interactive_mode(model, tokenizer, device, labels):
    """Run interactive prediction mode."""
    print("\n" + "=" * 50)
    print("WiQaya Text Model - Interactive Testing")
    print("=" * 50)
    print("Enter Arabic text to classify.")
    print("Type 'quit' or 'exit' to stop.")
    print("=" * 50)

    while True:
        try:
            text = input("\nEnter text: ").strip()

            if text.lower() in ["quit", "exit", "q"]:
                print("Goodbye!")
                break

            if not text:
                print("Please enter some text.")
                continue

            result = predict(text, model, tokenizer, device, labels)
            print_result(text, result)

        except KeyboardInterrupt:
            print("\nGoodbye!")
            break


# ==============================================
# MAIN
# ==============================================

if __name__ == "__main__":
    # Get project root
    project_root = get_project_root()
    os.chdir(project_root)

    # Load model
    model, tokenizer, device = load_model(CONFIG["model_path"])

    # Run interactive mode
    interactive_mode(model, tokenizer, device, CONFIG["labels"])
