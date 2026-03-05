"""
WiQaya API Server for n8n Integration
======================================
Flask API server for harmful content detection using the fine-tuned MARBERT model.

Usage:
    python api_server_wiqaya.py

Author: WiQaya Project
"""

import os
import sys
os.environ["TRANSFORMERS_NO_ADVISORY_WARNINGS"] = "1"
import warnings
import logging
warnings.filterwarnings("ignore")
logging.disable(logging.WARNING)

from flask import Flask, request, jsonify
from flask_cors import CORS
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification

app = Flask(__name__)
CORS(app)

# ==============================================
# AUTO-DETECT MODEL PATH
# ==============================================

def find_model_path():
    """Auto-detect the correct model path"""
    
    possible_paths = [
        "data/models/marbert-finetuned/final",
        "models/marbert-finetuned/final",
        "models/marbert-finetuned",
        "../models/marbert-finetuned/final",
        "../models/marbert-finetuned",
    ]
    
    for path in possible_paths:
        config_file = os.path.join(path, "config.json")
        if os.path.exists(config_file):
            print(f"✓ Found model at: {path}")
            return path
    
    # If not found, print directory structure to help debug
    print("\n❌ Model not found in expected locations.")
    print("\nCurrent directory:", os.getcwd())
    print("\nLooking for model in these locations:")
    for path in possible_paths:
        exists = "✓" if os.path.exists(path) else "✗"
        print(f"  {exists} {path}")
    
    if os.path.exists("models"):
        print("\nContents of models/ directory:")
        for item in os.listdir("models"):
            print(f"  - {item}")
            if os.path.isdir(f"models/{item}"):
                print(f"    Contents:")
                for subitem in os.listdir(f"models/{item}"):
                    print(f"      - {subitem}")
    
    return None

# ==============================================
# CONFIGURATION
# ==============================================

MODEL_PATH = find_model_path()

if MODEL_PATH is None:
    print("\n" + "="*70)
    print("ERROR: Could not find model")
    print("="*70)
    print("\nPlease ensure you're running from the WiQaya project root directory")
    print("and that the model exists at: models/marbert-finetuned/final/")
    print("\nExpected files in model directory:")
    print("  - config.json")
    print("  - pytorch_model.bin")
    print("  - tokenizer_config.json")
    print("  - vocab.txt")
    sys.exit(1)

CONFIG = {
    "model_path": MODEL_PATH,
    "labels": ["safe", "low", "medium", "high"],
    "max_length": 128,
    "min_harmful_confidence": 0.65,
    "harmful_threshold": 0.70,
}

LABEL_INFO = {
    "safe": "Safe - Normal content",
    "low": "Low Risk - Mildly offensive",
    "medium": "Medium Risk - Clearly harmful",
    "high": "High Risk - Severe, requires immediate attention"
}

ACTION_MAP = {
    "safe": "allow",
    "low": "allow",
    "medium": "review",
    "high": "block"
}

# ==============================================
# MODEL LOADING
# ==============================================

class WiQayaDetector:
    """WiQaya harmful content detector"""
    
    def __init__(self, model_path):
        """Load model and tokenizer"""
        
        print(f"\nLoading WiQaya model from: {model_path}")
        
        try:
            self.tokenizer = AutoTokenizer.from_pretrained(model_path)
            self.model = AutoModelForSequenceClassification.from_pretrained(model_path)
            
            self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            self.model.to(self.device)
            self.model.eval()
            
            self.labels = CONFIG["labels"]
            
            print(f"✓ Model loaded successfully")
            print(f"✓ Device: {self.device}")
            if torch.cuda.is_available():
                print(f"✓ GPU: {torch.cuda.get_device_name(0)}")
        
        except Exception as e:
            print(f"\n❌ Error loading model: {e}")
            print("\nModel directory contents:")
            if os.path.exists(model_path):
                for item in os.listdir(model_path):
                    print(f"  - {item}")
            raise
    
    def predict(self, text):
        """Predict the label for a given text"""
        
        # Tokenize
        inputs = self.tokenizer(
            text,
            return_tensors="pt",
            padding=True,
            truncation=True,
            max_length=CONFIG["max_length"]
        )
        
        # Move to device
        inputs = {k: v.to(self.device) for k, v in inputs.items()}
        
        # Predict
        with torch.no_grad():
            outputs = self.model(**inputs)
            probabilities = torch.nn.functional.softmax(outputs.logits, dim=-1)
            predicted_class = torch.argmax(probabilities, dim=-1).item()
            confidence = probabilities[0][predicted_class].item()
        
        predicted_label = self.labels[predicted_class]
        all_scores = {
            label: float(probabilities[0][i].item()) 
            for i, label in enumerate(self.labels)
        }
        
        fallback_applied = False
        fallback_reason = None
        original_prediction = predicted_label
        
        # Safe fallback logic
        if predicted_label in ["low", "medium", "high"]:
            harmful_scores = {k: v for k, v in all_scores.items() if k != "safe"}
            max_harmful_prob = max(harmful_scores.values())
            total_harmful_prob = sum(harmful_scores.values())
            
            if max_harmful_prob < CONFIG["min_harmful_confidence"]:
                predicted_label = "safe"
                confidence = all_scores["safe"]
                fallback_applied = True
                fallback_reason = "max_confidence_threshold"
            
            elif total_harmful_prob < CONFIG["harmful_threshold"]:
                predicted_label = "safe"
                confidence = 1.0 - total_harmful_prob
                fallback_applied = True
                fallback_reason = "total_probability_threshold"
        
        return {
            "label": predicted_label,
            "confidence": round(confidence, 4),
            "all_scores": {k: round(v, 4) for k, v in all_scores.items()},
            "fallback_applied": fallback_applied,
            "fallback_reason": fallback_reason,
            "original_prediction": original_prediction if fallback_applied else None,
            "description": LABEL_INFO[predicted_label],
            "recommended_action": ACTION_MAP[predicted_label]
        }

# ==============================================
# INITIALIZE DETECTOR
# ==============================================

print("="*70)
print("🚀 WiQaya API Server - Starting...")
print("="*70)

try:
    detector = WiQayaDetector(CONFIG["model_path"])
    print("\n✅ WiQaya detector ready!")
except Exception as e:
    print(f"\n❌ Failed to initialize detector")
    sys.exit(1)

# ==============================================
# API ENDPOINTS
# ==============================================

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model': 'WiQaya MARBERT',
        'model_path': CONFIG["model_path"],
        'device': str(detector.device),
        'labels': CONFIG["labels"]
    })

@app.route('/analyze', methods=['POST'])
def analyze():
    """Analyze single text for harmful content"""
    
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'error': 'No JSON data provided'
            }), 400
        
        text = data.get('text', '').strip()
        
        if not text:
            return jsonify({
                'success': False,
                'error': 'No text provided. Include "text" field in request body.'
            }), 400
        
        # Analyze text
        result = detector.predict(text)
        
        # Build response
        response = {
            'success': True,
            'text': text,
            'prediction': result['label'],
            'confidence': result['confidence'],
            'description': result['description'],
            'recommended_action': result['recommended_action'],
            'all_scores': result['all_scores'],
            'metadata': {
                'fallback_applied': result['fallback_applied'],
                'fallback_reason': result['fallback_reason'],
                'original_prediction': result['original_prediction'],
                'source': data.get('source', 'unknown'),
                'timestamp': data.get('timestamp', None)
            }
        }
        
        return jsonify(response)
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/batch', methods=['POST'])
def batch_analyze():
    """Analyze multiple texts at once"""
    
    try:
        data = request.get_json()
        
        if not data or 'texts' not in data:
            return jsonify({
                'success': False,
                'error': 'No "texts" array provided in request body'
            }), 400
        
        texts = data.get('texts', [])
        
        if not isinstance(texts, list):
            return jsonify({
                'success': False,
                'error': '"texts" must be an array'
            }), 400
        
        if len(texts) > 100:
            return jsonify({
                'success': False,
                'error': 'Maximum 100 texts per request'
            }), 400
        
        # Analyze each text
        results = []
        for i, text_item in enumerate(texts):
            if isinstance(text_item, dict):
                text = text_item.get('text', '')
                text_id = text_item.get('id', i)
            else:
                text = str(text_item)
                text_id = i
            
            if text.strip():
                result = detector.predict(text)
                results.append({
                    'id': text_id,
                    'text': text,
                    'prediction': result['label'],
                    'confidence': result['confidence'],
                    'recommended_action': result['recommended_action'],
                    'all_scores': result['all_scores']
                })
        
        return jsonify({
            'success': True,
            'count': len(results),
            'results': results
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/', methods=['GET'])
def home():
    """API documentation"""
    
    return jsonify({
        'name': 'WiQaya Harmful Content Detection API',
        'version': '1.0',
        'model': 'MARBERT Fine-tuned',
        'labels': CONFIG["labels"],
        'endpoints': {
            'GET /health': 'Health check',
            'POST /analyze': 'Analyze single text',
            'POST /batch': 'Analyze multiple texts (max 100)',
            'GET /': 'API documentation'
        },
        'example_request': {
            'endpoint': '/analyze',
            'method': 'POST',
            'headers': {
                'Content-Type': 'application/json'
            },
            'body': {
                'text': 'السلام عليكم',
                'source': 'twitter'
            }
        },
        'docker_n8n_url': 'http://host.docker.internal:5000/analyze'
    })

# ==============================================
# MAIN
# ==============================================

if __name__ == '__main__':
    print("\n" + "="*70)
    print("✅ WiQaya API Server Ready!")
    print("="*70)
    print(f"\n📍 Server running at: http://localhost:5000")
    print(f"📁 Model loaded from: {CONFIG['model_path']}")
    print("\n📚 Endpoints:")
    print("   GET  http://localhost:5000/         - API documentation")
    print("   GET  http://localhost:5000/health   - Health check")
    print("   POST http://localhost:5000/analyze  - Analyze text")
    print("   POST http://localhost:5000/batch    - Batch analysis")
    
    print("\n🐳 For n8n Docker container, use:")
    print("   http://host.docker.internal:5000/analyze")
    
    print("\n💡 Test with curl:")
    print('   curl -X POST http://localhost:5000/analyze \\')
    print('        -H "Content-Type: application/json" \\')
    print('        -d \'{"text":"مرحبا كيف حالك"}\'')
    
    print("\n" + "="*70 + "\n")
    
    # Run server
    app.run(host='0.0.0.0', port=5000, debug=False)