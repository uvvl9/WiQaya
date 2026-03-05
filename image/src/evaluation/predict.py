"""
WiQaya Image Model - Prediction Script
=======================================
Usage:
    python src/evaluation/predict.py
"""

import os
import sys
import json
import warnings
warnings.filterwarnings("ignore")
from openai import OpenAI
from dotenv import load_dotenv

# ==============================================
# CONFIGURATION
# ==============================================

CONFIG = {
    "base_url": "https://openrouter.ai/api/v1",
    "model": "qwen/qwen3-vl-30b-a3b-thinking",
    "severity_labels": ["safe", "low", "medium", "high"],
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
}

LABEL_INFO = {
    "safe":   "Safe - Normal content",
    "low":    "Low Risk - Mildly offensive",
    "medium": "Medium Risk - Clearly harmful",
    "high":   "High Risk - Severe, requires attention",
}

PROMPT = """You are a content moderation AI. Analyze the image and classify it.
Return ONLY a valid JSON object with this exact format (no markdown, no extra text):
{
  "severity": "safe" or "low" or "medium" or "high",
  "types": [],
  "reason": "one sentence explanation"
}

Severity levels:
- safe: Normal, non-harmful content
- low: Mildly offensive or borderline content content (mild stereotypes, subtle mockery)
- medium: Clearly harmful content (racist memes, dehumanizing portrayals, targeted mockery)
- high: Severe content requiring immediate attention (explicit gore, extreme hate, graphic violence)

Types (can be multiple, must be empty array [] if severity is safe):
- Violence: Physical harm, gore, weapons used threateningly
- Harassment: Bullying, targeted abuse, threats against a person
- Hate: Hate symbols, discriminatory or racist content, racial mockery, caricatures targeting ethnic or religious groups, dehumanizing portrayals of any group
- Sexual: Explicit or sexually suggestive content
- Selfharm: Self-injury or suicide-related content

Rules:
- If severity is "safe", types MUST be []
- types can contain multiple values if the image qualifies for more than one
- Racial mockery and memes that demean ethnic groups MUST be classified as Hate, not safe
- When in doubt between safe and harmful, lean toward flagging it"""

# ==============================================
# HELPER FUNCTIONS
# ==============================================

def get_project_root():
    """Get the image module root directory (image/)."""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.dirname(os.path.dirname(current_dir))


def load_client(project_root):
    """Initialize OpenRouter client using API key from .env."""
    load_dotenv(os.path.join(project_root, ".env"))
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        print("ERROR: OPENROUTER_API_KEY not found in .env file")
        sys.exit(1)
    return OpenAI(api_key=api_key, base_url=CONFIG["base_url"])


def analyze_image(url, client):
    """Send image URL to OpenRouter vision model and return classification."""
    try:
        response = client.chat.completions.create(
            model=CONFIG["model"],
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "image_url", "image_url": {"url": url}},
                        {"type": "text", "text": PROMPT},
                    ],
                }
            ],
        )

        raw = response.choices[0].message.content.strip()

        # Strip <think>...</think> tags from thinking models (e.g. Qwen3 thinking variant)
        if "<think>" in raw:
            raw = raw.split("</think>")[-1].strip()

        # Strip markdown code fences if model wraps response in them
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
            raw = raw.strip()

        result = json.loads(raw)

        severity = result.get("severity", "safe").lower()
        types = result.get("types", [])
        reason = result.get("reason", "")

        # Sanitize
        if severity not in CONFIG["severity_labels"]:
            severity = "safe"
        types = [t for t in types if t in CONFIG["type_labels"]]
        if severity == "safe":
            types = []

        return {"severity": severity, "types": types, "reason": reason, "error": None}

    except json.JSONDecodeError:
        return {
            "severity": "safe",
            "types": [],
            "reason": "Could not parse model response",
            "error": "Invalid JSON returned by model",
        }
    except Exception as e:
        return {"severity": None, "types": [], "reason": "", "error": str(e)}


def print_result(url, result):
    """Print prediction result in a formatted way."""
    print("\n" + "=" * 50)
    print(f"Image: {url}")
    print("-" * 50)

    if result["error"] and result["severity"] is None:
        print(f"ERROR: {result['error']}")
        print("=" * 50)
        return

    severity = result["severity"]
    types = result["types"]

    print(f"Prediction: {severity.upper()}")
    print(f"Description: {LABEL_INFO[severity]}")
    print(f"Types: {', '.join(types) if types else 'None'}")
    print(f"Reason: {result['reason']}")

    if result["error"]:
        print(f"Warning: {result['error']}")

    print("=" * 50)


def interactive_mode(client):
    """Run interactive prediction mode."""
    print("\n" + "=" * 50)
    print("WiQaya Image Model - Interactive Testing")
    print("=" * 50)
    print("Enter a public image URL to analyze.")
    print("Type 'quit' or 'exit' to stop.")
    print("=" * 50)

    while True:
        try:
            url = input("\nEnter image URL: ").strip()

            if url.lower() in ["quit", "exit", "q"]:
                print("Goodbye!")
                break

            if not url:
                print("Please enter a URL.")
                continue

            if not url.startswith("http"):
                print("Invalid URL. Must start with http.")
                continue

            print("Analyzing...")
            result = analyze_image(url, client)
            print_result(url, result)

        except KeyboardInterrupt:
            print("\nGoodbye!")
            break


# ==============================================
# MAIN
# ==============================================

if __name__ == "__main__":
    project_root = get_project_root()
    os.chdir(project_root)

    print("=" * 60)
    print("WiQaya Image Model - Prediction")
    print("=" * 60)
    print(f"Model: {CONFIG['model']}")
    print("=" * 60)

    client = load_client(project_root)
    print("OpenRouter client initialized\n")

    interactive_mode(client)
