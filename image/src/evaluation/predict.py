"""
WiQaya Image Model - Standalone Prediction Script
===================================================
Interactive terminal tool for testing image classification without running the full API.

PURPOSE:
    This script lets us quickly test how the model classifies a specific image by
    pasting its URL directly into the terminal. Useful during development and demos
    to verify the model's behavior on specific examples before deploying the API.

HOW IT WORKS:
    1. Load API key from .env
    2. Create OpenRouter client (same model as the API)
    3. Enter interactive loop — paste an image URL, get instant classification

DIFFERENCE FROM api_image.py:
    - api_image.py is a server that runs 24/7 and handles requests from n8n
    - predict.py is a one-off testing tool you run manually in the terminal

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
# Must match api_image.py exactly — same model, same labels, same thresholds
# ==============================================

CONFIG = {
    "base_url": "https://openrouter.ai/api/v1",

    # Qwen3-VL 30B with thinking mode — same model used in production API
    "model": "qwen/qwen3-vl-30b-a3b-thinking",

    "severity_labels": ["safe", "low", "medium", "high"],
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
}

# Human-readable descriptions for each severity level — shown in terminal output
LABEL_INFO = {
    "safe":   "Safe - Normal content",
    "low":    "Low Risk - Mildly offensive",
    "medium": "Medium Risk - Clearly harmful",
    "high":   "High Risk - Severe, requires attention",
}

# ==============================================
# PROMPT
# Identical to the one in api_image.py — ensures test results match production behavior
# ==============================================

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
    """
    Navigate up to the image/ root directory so we can find the .env file.
    File is at: image/src/evaluation/predict.py
    Root is at: image/
    So we go up 2 levels from the script's directory.
    """
    current_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.dirname(os.path.dirname(current_dir))


def load_client(project_root):
    """
    Initialize OpenRouter client using the API key stored in .env.
    Exits immediately if the key is missing — no key, no API calls.
    """
    load_dotenv(os.path.join(project_root, ".env"))
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        print("ERROR: OPENROUTER_API_KEY not found in .env file")
        sys.exit(1)
    # The standard OpenAI client works with OpenRouter by just overriding base_url
    return OpenAI(api_key=api_key, base_url=CONFIG["base_url"])


def analyze_image(url, client):
    """
    Send image URL to the OpenRouter vision model and return structured classification.

    The model receives the image as a URL (not base64) — this is more efficient
    for large images and avoids encoding overhead.

    Parsing steps:
      1. Strip <think>...</think> from thinking models — we only want the final answer
      2. Strip markdown code fences if the model wraps JSON in them
      3. Parse JSON and sanitize — reject unknown labels, enforce safe→types=[]
    """
    try:
        response = client.chat.completions.create(
            model=CONFIG["model"],
            messages=[
                {
                    "role": "user",
                    "content": [
                        # Multi-modal message: image URL + text prompt in one message
                        {"type": "image_url", "image_url": {"url": url}},
                        {"type": "text", "text": PROMPT},
                    ],
                }
            ],
        )

        raw = response.choices[0].message.content.strip()

        # Qwen3 thinking variant outputs internal reasoning inside <think> tags.
        # We only want what comes after </think> — that's the final JSON answer.
        if "<think>" in raw:
            raw = raw.split("</think>")[-1].strip()

        # Some model variants wrap the JSON in ```json ... ``` — strip those fences
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
            raw = raw.strip()

        result = json.loads(raw)

        severity = result.get("severity", "safe").lower()
        types = result.get("types", [])
        reason = result.get("reason", "")

        # Sanitize: reject any label not in our defined list (model hallucination)
        if severity not in CONFIG["severity_labels"]:
            severity = "safe"
        types = [t for t in types if t in CONFIG["type_labels"]]
        if severity == "safe":
            types = []   # enforce the rule: safe content has no types

        return {"severity": severity, "types": types, "reason": reason, "error": None}

    except json.JSONDecodeError:
        # Model returned something unparseable — default to safe (fail safe)
        return {
            "severity": "safe",
            "types": [],
            "reason": "Could not parse model response",
            "error": "Invalid JSON returned by model",
        }
    except Exception as e:
        return {"severity": None, "types": [], "reason": "", "error": str(e)}


def print_result(url, result):
    """
    Print the classification result in a clear, readable format.
    Shows severity, description, content types, and the model's reasoning.
    """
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
    print(f"Reason: {result['reason']}")    # model's one-sentence justification

    if result["error"]:
        print(f"Warning: {result['error']}")

    print("=" * 50)


def interactive_mode(client):
    """
    Interactive testing loop — paste any public image URL and see the classification.
    Type 'quit' or press Ctrl+C to exit.

    This is the primary way to test model behavior on specific images during
    development without going through the full n8n → API workflow.
    """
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

            print("Analyzing...")   # model call takes a few seconds
            result = analyze_image(url, client)
            print_result(url, result)

        except KeyboardInterrupt:
            print("\nGoodbye!")
            break


# ==============================================
# MAIN
# ==============================================

if __name__ == "__main__":
    # Change working directory to image/ so relative paths in .env work correctly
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
