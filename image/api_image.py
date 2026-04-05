"""
WiQaya Image API
=================
Flask API server for image harmful content detection using OpenRouter (Qwen3 VL).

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

app = Flask(__name__)
CORS(app)

# ==============================================
# CONFIGURATION
# ==============================================

CONFIG = {
    "base_url": "https://openrouter.ai/api/v1",
    "model": "qwen/qwen3-vl-30b-a3b-thinking",
    "severity_labels": ["safe", "low", "medium", "high"],
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
}

ACTION_MAP = {
    "safe": "allow",
    "low": "allow",
    "medium": "review",
    "high": "block"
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

client = OpenAI(api_key=api_key, base_url=CONFIG["base_url"])
print(f"OpenRouter client initialized")
print(f"Model: {CONFIG['model']}")

# ==============================================
# IMAGE ANALYSIS FUNCTION
# ==============================================

def analyze_image(image_url):
    """Send image URL to OpenRouter vision model and return classification."""
    try:
        response = client.chat.completions.create(
            model=CONFIG["model"],
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "image_url", "image_url": {"url": image_url}},
                        {"type": "text", "text": PROMPT},
                    ],
                }
            ],
        )

        raw = response.choices[0].message.content.strip()

        # Strip <think>...</think> tags from thinking models
        if "<think>" in raw:
            raw = raw.split("</think>")[-1].strip()

        # Strip markdown code fences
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

        return {
            "severity": severity,
            "types": types,
            "reason": reason,
            "recommended_action": ACTION_MAP[severity],
            "error": None,
        }

    except json.JSONDecodeError:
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
# ==============================================

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model': CONFIG["model"],
        'labels': CONFIG["severity_labels"],
        'type_labels': CONFIG["type_labels"],
    })


@app.route('/analyze-image', methods=['POST'])
def analyze():
    """Analyze a single image URL for harmful content"""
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
                'source': data.get('source', 'unknown'),
                'timestamp': data.get('timestamp', None),
                'model': CONFIG["model"],
            }
        }

        if result["error"]:
            response["warning"] = result["error"]

        return jsonify(response)

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/', methods=['GET'])
def home():
    """API documentation"""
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
        'docker_n8n_url': 'http://host.docker.internal:5001/analyze-image'
    })

# ==============================================
# MAIN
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

    app.run(host='0.0.0.0', port=5001, debug=False)
