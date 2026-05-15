"""
WiQaya Image API
=================
Flask API server for image harmful content detection using OpenRouter (Qwen3 VL).

WHY A CLOUD API INSTEAD OF A LOCAL MODEL?
    Vision-language models (VLMs) capable of nuanced content moderation require
    30B+ parameters. Running Qwen3-VL locally would need ~60 GB of GPU VRAM,
    which is not feasible in a deployment environment. We instead call OpenRouter,
    which hosts the model in the cloud and gives us the same results via an
    OpenAI-compatible API — zero local GPU required.

HOW IT FITS INTO THE SYSTEM:
    n8n (automation) → POST /analyze-image (image URL) → OpenRouter (Qwen3 VL) → result
    The result (severity + types) is saved to Supabase and shown on the dashboard.

Usage:
    python api_image.py

Author: WiQaya Project
"""

import os
import sys
import json
import warnings
warnings.filterwarnings("ignore")

from flask import Flask, request, jsonify
from flask_cors import CORS
from openai import OpenAI
from dotenv import load_dotenv

# Flask is used here (instead of FastAPI) because this API only has a few simple
# endpoints and doesn't need async support or complex request validation.
app = Flask(__name__)
CORS(app)   # allow cross-origin requests from n8n running in Docker

# ==============================================
# CONFIGURATION
# All model settings and label definitions in one place
# ==============================================

CONFIG = {
    # OpenRouter acts as a unified gateway to many AI models.
    # We use their API endpoint with the standard OpenAI client library.
    "base_url": "https://openrouter.ai/api/v1",

    # Qwen3-VL 30B with "thinking" mode: the model reasons internally before
    # producing its final answer. This improves accuracy on borderline cases.
    "model": "qwen/qwen3-vl-30b-a3b-thinking",

    # 4 severity levels — ordered from least to most harmful
    "severity_labels": ["safe", "low", "medium", "high"],

    # 5 content type categories — can be combined (e.g., Violence + Hate)
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
}

# Maps severity to a recommended action — used by n8n to decide what to do with the post
ACTION_MAP = {
    "safe":   "allow",    # post is fine — no action needed
    "low":    "allow",    # borderline but still allowed — logged for monitoring
    "medium": "review",   # flagged for human review before action
    "high":   "block"     # severe content — blocked immediately
}

# ==============================================
# PROMPT ENGINEERING
# The prompt is the core of the image API — it tells the model exactly how to classify.
# Key design decisions:
#   1. Force JSON output — prevents free-text responses we can't parse
#   2. Define each severity level precisely — reduces ambiguity
#   3. Explicitly list type categories — model picks from known options only
#   4. Rule: safe → types must be [] — enforces consistency in output
#   5. Racial mockery rule — we noticed the model under-flagging memes, so we added it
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
- low: Mildly offensive or borderline content (mild stereotypes, subtle mockery)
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
# INITIALIZE CLIENT
# Loads API key from .env and creates the OpenRouter connection
# ==============================================

print("=" * 70)
print("WiQaya Image API - Starting...")
print("=" * 70)

# Load .env from the same directory as this script
script_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(script_dir, ".env"))

api_key = os.getenv("OPENROUTER_API_KEY")
if not api_key:
    print("\nERROR: OPENROUTER_API_KEY not found in .env file")
    print(f"Looking in: {os.path.join(script_dir, '.env')}")
    sys.exit(1)

# The OpenAI client works with OpenRouter by just changing the base_url —
# same library, different backend. No separate SDK needed.
client = OpenAI(api_key=api_key, base_url=CONFIG["base_url"])
print(f"OpenRouter client initialized")
print(f"Model: {CONFIG['model']}")

# ==============================================
# IMAGE ANALYSIS FUNCTION
# Sends the image URL to the cloud model and parses the structured response
# ==============================================

def analyze_image(image_url):
    """
    Send image URL to OpenRouter vision model and return classification.

    The model receives both the image (by URL) and the prompt in the same message.
    This is the standard multi-modal message format for vision models.
    Response parsing handles two common model quirks:
      - Thinking models wrap their reasoning in <think>...</think> before the answer
      - Some models wrap JSON in markdown code fences (```json ... ```)
    """
    try:
        response = client.chat.completions.create(
            model=CONFIG["model"],
            messages=[
                {
                    "role": "user",
                    "content": [
                        # The image is passed as a URL — the model fetches and analyzes it
                        {"type": "image_url", "image_url": {"url": image_url}},
                        # The classification instructions follow the image
                        {"type": "text", "text": PROMPT},
                    ],
                }
            ],
        )

        raw = response.choices[0].message.content.strip()

        # Qwen3 "thinking" variant outputs its internal reasoning inside <think> tags
        # before the actual answer. We discard the thinking part and keep only the JSON.
        if "<think>" in raw:
            raw = raw.split("</think>")[-1].strip()

        # Some model variants wrap JSON in markdown code fences — strip them
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
            raw = raw.strip()

        result = json.loads(raw)

        severity = result.get("severity", "safe").lower()
        types = result.get("types", [])
        reason = result.get("reason", "")

        # Sanitize model output: reject unknown labels, enforce safe→no types rule
        if severity not in CONFIG["severity_labels"]:
            severity = "safe"
        types = [t for t in types if t in CONFIG["type_labels"]]
        if severity == "safe":
            types = []   # model sometimes returns types for safe content — we ignore them

        return {
            "severity": severity,
            "types": types,
            "reason": reason,
            "recommended_action": ACTION_MAP[severity],
            "error": None,
        }

    except json.JSONDecodeError:
        # Model returned something we couldn't parse — fail safe
        return {
            "severity": "safe",
            "types": [],
            "reason": "Could not parse model response",
            "recommended_action": "allow",
            "error": "Invalid JSON returned by model",
        }
    except Exception as e:
        return {
            "severity": None,
            "types": [],
            "reason": "",
            "recommended_action": None,
            "error": str(e),
        }

# ==============================================
# API ENDPOINTS
# Three endpoints: health check, image analysis, and documentation
# ==============================================

@app.route('/health', methods=['GET'])
def health():
    """Health check — n8n calls this to verify the API is running before processing."""
    return jsonify({
        'status': 'healthy',
        'model': CONFIG["model"],
        'labels': CONFIG["severity_labels"],
        'type_labels': CONFIG["type_labels"],
    })


@app.route('/analyze-image', methods=['POST'])
def analyze():
    """
    Main endpoint — analyze a single image URL for harmful content.

    Expected request body:
        { "image_url": "https://...", "source": "twitter" }

    Returns:
        severity (safe/low/medium/high), types (list), reason, recommended_action
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'success': False, 'error': 'No JSON data provided'}), 400

        image_url = data.get('image_url', '').strip()

        if not image_url:
            return jsonify({
                'success': False,
                'error': 'No image_url provided. Include "image_url" field in request body.'
            }), 400

        if not image_url.startswith("http"):
            return jsonify({
                'success': False,
                'error': 'Invalid image_url. Must start with http.'
            }), 400

        result = analyze_image(image_url)

        # Hard failure: model returned an error and no severity at all
        if result["error"] and result["severity"] is None:
            return jsonify({
                'success': False,
                'error': result["error"]
            }), 500

        response = {
            'success': True,
            'image_url': image_url,
            'prediction': result['severity'],
            'types': result['types'],
            'reason': result['reason'],
            'recommended_action': result['recommended_action'],
            'metadata': {
                'source': data.get('source', 'unknown'),   # which platform the image came from
                'timestamp': data.get('timestamp', None),
                'model': CONFIG["model"],
            }
        }

        # Soft failure: we got a result but with a warning (e.g. JSON parsing quirk)
        if result["error"]:
            response["warning"] = result["error"]

        return jsonify(response)

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/', methods=['GET'])
def home():
    """API documentation — shows available endpoints and example request."""
    return jsonify({
        'name': 'WiQaya Image Content Detection API',
        'version': '1.0',
        'model': CONFIG["model"],
        'labels': CONFIG["severity_labels"],
        'type_labels': CONFIG["type_labels"],
        'endpoints': {
            'GET /health': 'Health check',
            'POST /analyze-image': 'Analyze single image URL',
            'GET /': 'API documentation',
        },
        'example_request': {
            'endpoint': '/analyze-image',
            'method': 'POST',
            'headers': {'Content-Type': 'application/json'},
            'body': {
                'image_url': 'https://example.com/image.jpg',
                'source': 'twitter'
            }
        },
        # When called from inside a Docker container (e.g. n8n), use host.docker.internal
        # instead of localhost to reach services running on the host machine
        'docker_n8n_url': 'http://host.docker.internal:5001/analyze-image'
    })

# ==============================================
# MAIN — start the Flask server
# ==============================================

if __name__ == '__main__':
    print("\n" + "=" * 70)
    print("WiQaya Image API Ready!")
    print("=" * 70)
    print(f"\nServer running at: http://localhost:5001")
    print(f"Model: {CONFIG['model']}")
    print("\nEndpoints:")
    print("   GET  http://localhost:5001/              - API documentation")
    print("   GET  http://localhost:5001/health        - Health check")
    print("   POST http://localhost:5001/analyze-image - Analyze image")

    print("\nFor n8n Docker container, use:")
    print("   http://host.docker.internal:5001/analyze-image")

    print("\nTest with curl:")
    print('   curl -X POST http://localhost:5001/analyze-image \\')
    print('        -H "Content-Type: application/json" \\')
    print('        -d \'{"image_url":"https://example.com/image.jpg"}\'')

    print("\n" + "=" * 70 + "\n")

    # host='0.0.0.0' makes the server accessible from other machines (e.g. Docker)
    app.run(host='0.0.0.0', port=5001, debug=False)
