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
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
    "max_length": 128,
    "min_harmful_confidence": 0.65,
    "harmful_threshold": 0.70,
}

# Keywords used to determine content type (rule-based, applied after severity prediction)
TYPE_KEYWORDS = {
    "Violence": [
        # Kill / slaughter / burn
        "اقتل", "قتل", "سأقتل", "سأقتلك", "بقتلك", "راح اقتلك", "ذبح", "سأذبح", "سأذبحك", "اذبحك",
        "حرق", "سأحرق", "سأحرقك", "احرقك", "طعن", "سأطعن", "سأطعنك", "اطعنك",
        "سأضرب", "اضربك", "بضربك", "سأرمي", "ارميك",
        # Crush / tear / destroy
        "سأسحق", "اسحقك", "سأمزق", "امزقك", "سأفرم", "سأبيد", "سأهلك", "سأدمر", "ادمرك",
        "سأسحل", "اسحلك", "سأشوه", "اشوهك", "سأفقأ", "افقأ عين",
        "سأخنق", "اخنقك", "سأغرق", "اغرقك", "سأسلخ", "اسلخك",
        "سأهشم", "اهشم", "سأكسر", "اكسر",
        # Weapons
        "سأطلق النار", "رصاصة", "سكين", "مسدس", "بندقية", "سلاح",
        "انتظر السكين", "سأغرز السكين",
        # Blood / death
        "دمك", "دماءك", "دمك حلال", "دمك مباح", "دمك سيسيل",
        "جثتك", "جثة", "أشلاء", "أشلاءك",
        "موتك على يدي", "قتلك بيدي", "سأقرر متى تموت", "سأختار طريقة موتك",
        "موتك عيد", "موتك فرحتي", "موتك حياتي", "موتك قراري",
        "سأحتفل بنهايتك", "سأرقص على جثتك", "سأرقص فوق قبرك",
        "جهز كفنك", "قبرك جاهز", "احفر قبرك", "كفنك",
        "سأحرق بالبنزين", "سأحرق بالأسيد",
        "سأفجر", "سأنسف", "سأفتك", "افتك فيك",
        # Body parts violence
        "سأقطع", "اقطع رأسك", "سأفصل رأسك", "سأقطع لسانك",
        "سأفتح بطنك", "سأنزع أحشاءك", "سأمزق جسد",
        "سأفرم لحم", "سأبعثر أعضاء", "سأبعثر أشلاء",
        "سأملأ جسمك رصاص", "سأكسر جمجمتك", "سأكسر عظامك",
        "سأسقي التراب", "سأروي الأرض بدمك",
        # Dialectal violence
        "بذبحك", "بحرقك", "بقتلك", "بطعنك", "بكسرك", "بدمرك",
        "راح اذبحك", "راح احرقك",
        "ستموت", "ستلقى حتفك", "نهايتك", "نهايتك اقتربت",
    ],
    "Harassment": [
        # Animal insults
        "يا كلب", "يا حمار", "يا خنزير", "يا تيس", "يا بقرة", "يا حيوان", "يا قرد",
        "يا ثور", "يا دجاجة", "يا فأر", "يا ذبابة", "يا صرصار", "يا دودة", "يا ثعبان",
        "يا حشرة", "يا بعوضة", "يا قملة", "يا ضبع", "يا غراب", "يا خروف", "يا عقرب",
        "كلب قذر", "حمار أهبل", "خنزير نجس", "بقرة غبية",
        # Direct insults (يا + insult)
        "يا غبي", "يا احمق", "يا أحمق", "يا تافه", "يا حقير", "يا وسخ", "يا نذل", "يا خسيس",
        "يا جبان", "يا فاشل", "يا بليد", "يا معتوه", "يا أهبل", "يا مجنون", "يا أبله",
        "يا سافل", "يا وضيع", "يا رخيص", "يا بائس", "يا منبوذ", "يا ملعون",
        "يا مهمل", "يا كسول", "يا طفيلي", "يا جاحد", "يا نمام", "يا خائن",
        "يا همجي", "يا بربري", "يا متخلف", "يا منحط", "يا ساقط", "يا دنيء",
        "يا كذاب", "يا منافق", "يا مرائي", "يا متلون", "يا محتال", "يا نصاب", "يا دجال",
        "يا مغفل", "يا أخرق", "يا أرعن",
        "يا قبيح", "يا بشع", "يا كريه", "يا مقرف", "يا مقزز",
        "يا ديوث", "يا قواد",
        "يا معاق", "يا مشلول", "يا أعمى", "يا أطرش",
        "يا مريض نفسيا", "يا مختل عقليا", "يا شاذ", "يا منحرف",
        # Direct insults (أنت + insult)
        "أنت حيوان", "أنت وحش", "أنت شيطان", "أنت إبليس",
        "أنت عار", "أنت نفاية", "أنت زبالة", "أنت قمامة", "أنت حثالة",
        "أنت نحس", "أنت لعنة", "أنت مصيبة", "أنت كارثة",
        "أنت فاشل", "أنت تافه", "أنت حقير", "أنت غبي", "أنت أحمق",
        "أنت عديم الفائدة", "أنت لا تستحق", "أنت لا تساوي",
        "أنت مقرف", "أنت مقزز", "أنت قذر",
        "أنت بلا أخلاق", "أنت بلا قيمة", "أنت بلا قلب",
        "أنت متخلف", "أنت منحط", "أنت سافل",
        "نفاية بشرية", "قمامة بشرية", "زبالة المجتمع", "حثالة الناس",
        # (ابن + insult)
        "يا ابن الكلب", "يا ابن الحرام", "يا ابن الشوارع", "يا ابن السفالة",
        "ابن الكلب", "ابن الحرام", "ابن الزنا",
        # Shut up / go away
        "اخرس", "انقلع", "اطلع برا", "غور", "ارحل",
        "ابتعد عني", "اخرج من حياتي", "لا تكلمني",
        # Threats / stalking / targeted abuse
        "سأفضحك", "سأدمر سمعتك", "سأنشر أسرارك", "سأنشر صورك",
        "سأجعل الكل يكرهك", "سأدمر مستقبلك", "سأخرب بيتك", "سأدمر زواجك",
        "سأتابعك", "سأطاردك", "سأحاصرك", "سألاحقك",
        "لن تنام مرتاحا", "سأجعل حياتك كابوس", "سأجعل حياتك جحيم",
        "ستعيش في رعب", "أولادك سيدفعون الثمن",
        "سأنتقم", "ثأري منك", "ستدفع الثمن", "ستندم",
        # Dehumanization / worthlessness
        "لا أحد يحبك", "لا أحد يريدك", "الكل يكرهك", "الكل يتجنبك",
        "وجودك لعنة", "وجودك كارثة", "وجودك عبء", "ولادتك كانت لعنة",
        "حياتك فاشلة", "حياتك بلا معنى", "حياتك فارغة",
        "لا فائدة منك", "لا قيمة لك", "لا جدوى منك",
        "أنت عالة", "أنت عبء على الكل",
        "لن تنجح", "مستقبلك مظلم", "أنت بلا أمل",
        "وجهك يقرف", "وجهك منحوس", "شكلك يقرف", "شكلك بشع",
        # Cursing family
        "يلعن أبوك", "يلعن أمك", "يلعن", "لعنة على",
        "عرضك تحت رجلي", "شرفك في الوحل", "شرف عائلتك",
        # Common medium-level patterns (general insults without specific violence/sexual)
        "مثير للاشمئزاز", "رائحتك كريهة", "أنت مصدر تلوث",
        "خيبة أمل", "فضيحة", "أضحوكة", "عديم الشخصية",
        "وجودك غلطة", "خلقك كان خطأ", "كان الأفضل لو لم تأتي",
        "أنت صفر", "أنت لا شيء",
        "وباء", "طاعون", "سرطان", "جرثومة", "فيروس يجب",
        "طفيلي يجب", "حشرة تستحق",
    ],
    "Hate": [
        # Racial / ethnic slurs (anti-Black)
        "عبد", "عبيد", "يا عبد", "عبد أسود", "زنجي", "زنوج", "يا زنجي",
        "أسود قذر", "يا أسود", "وجهك أسود", "يا عبد الله", "يا خادم",
        "حبشي", "يا حبشي", "تكروني", "يا تكروني",
        # Anti-Asian / Anti-South Asian
        "بنقالي", "يا بنقالي", "يا هندي", "يا باكستاني",
        # Ethnic / tribal mockery
        "بدوي متخلف", "أعرابي", "يا أعرابي", "قبيلي جاهل",
        # Religious hate (anti-Jewish)
        "يهودي", "يهود", "يا يهودي", "يهودي قذر", "يهود قردة", "يهود خنازير",
        "أحفاد القردة", "أحفاد الخنازير", "ملاعين يهود",
        # Religious hate (anti-Christian)
        "نصارى", "نصارى خنازير", "يا نصراني", "صليبي",
        "كفرة النصارى", "عباد الصليب",
        # Religious hate (anti-Muslim / anti-Islam)
        "المسلمون إرهابيون", "المسلمون وحوش", "إرهابي", "يا إرهابي",
        "داعشي", "يا داعشي", "متطرف", "يا متطرف",
        # Religious hate (general)
        "كافر", "كفار", "يا كافر", "كفرة",
        "ملحد", "ملاحدة", "يا ملحد", "ملحد قذر",
        "مرتد", "مرتدين", "يا مرتد", "زنديق", "يا زنديق",
        "رافضي", "يا رافضي", "نواصب", "يا ناصبي",
        "وهابي", "يا وهابي", "خوارج", "يا خارجي",
        # Sectarian hate
        "شيعي قذر", "سني قذر", "يا شيعي", "يا سني",
        "صوفي ضال", "يا صوفي", "مبتدع", "يا مبتدع",
        # Discriminatory dehumanization
        "سلالة منحطة", "عرق أدنى", "عرق منحط", "جنس رديء", "نسل فاسد",
        "ذرية ملعونة", "نسل منتهي", "جينات فاسدة",
        "ما يستاهلون يعيشون", "لازم يبادون", "لازم ينقرضون",
        # Gender hate
        "النساء ناقصات عقل", "مكان المرأة المطبخ", "المرأة ما تفهم",
        "حريم ما يسوون شي", "البنات ما لهم قيمة",
        # Xenophobia / go back
        "ارجع لبلدك", "ارجعوا لبلادكم", "روح بلدك", "ما لك مكان هنا",
        "مالك حق تعيش هنا", "اطلع من بلدنا", "بلدنا مو لك",
        "أجنبي قذر", "يا أجنبي", "يا لاجئ", "لاجئين قذرين",
        # Disability hate
        "معاق ما يستاهل يعيش", "المعاقين عالة", "مجانين لازم يتحبسون",
    ],
    "Sexual": [
        # Explicit sexual words and conjugations
        "نيك", "ينيك", "تنيك", "انيك", "انيكك", "انيكه", "انيكها", "نايك", "منيك",
        "زبي", "زبك", "زبه", "زب",
        "كس", "كسك", "كسه", "كسمك", "كسمه", "كسم",
        "طيز", "طيزك", "طيزه", "طيزي",
        "شرموط", "شرموطة", "الشرموطة", "شراميط",
        "قحبة", "القحبة", "يا قحبة", "قحاب",
        "عاهرة", "يا عاهرة", "عاهرات",
        "زانية", "يا زانية", "زناة", "زنا",
        "فاجرة", "داعرة", "يا فاسقة", "فاسقة",
        # Family sexual insults
        "يا ابن العاهرة", "يا ابن الشرموطة", "يا ابن القحبة",
        "أمك شرموطة", "أمك عاهرة", "أختك قحبة", "أختك شرموطة",
        "عائلتك كلها عاهرات", "بنتك ستكون مثل أمها",
        "أمك فراش", "أمك تحت الرجال", "عرض أمك", "عرض أمك للبيع",
        "أختك على الرصيف",
        # Vulgar words
        "متناك", "يا متناك", "يا ابن المتناكة", "منيوك", "يا منيوك", "يا ابن المنيوكة",
        "مص زبي", "مص زب",
        "بزاز", "فرج", "اركب",
        # Rape
        "سأغتصب", "سأغتصبك", "اغتصاب", "غتصب", "اغتصبك",
    ],
    "Selfharm": [
        # Standard Arabic
        "انتحار", "انتحر", "الانتحار", "ينتحر",
        # Dialectal "I want to die" (Gulf)
        "ابغا اموت", "ابغى اموت", "أبغى اموت", "بغيت اموت",
        "ابي اموت", "أبي اموت", "ابيه اموت",
        # Dialectal "I want to die" (Levantine/Egyptian)
        "بدي اموت", "بدي أموت", "بدي موت",
        "عايز اموت", "عايزه اموت", "عاوز اموت",
        # General "I want to die"
        "ودي اموت", "ودي أموت", "اتمنى الموت", "اتمنى أموت",
        "نفسي اموت", "نفسي أموت",
        "حاسس اني بموت", "حاسس إني بموت",
        # Tired of life / no reason to live
        "تعبت من الحياة", "تعبت من العيش", "زهقت من الحياة", "مليت من الحياة",
        "ما ابغا اعيش", "ما أبغى أعيش", "ما ابي اعيش", "ما بدي اعيش",
        "حياتي ما تسوى", "حياتي لا تسوى", "حياتي ما تساوي",
        "مافي سبب اعيش", "ما في سبب للعيش", "ما في داعي للعيش",
        "اكره حياتي", "أكره حياتي", "أكره نفسي", "اكره نفسي",
        "تمنيت لو مت", "ليتني مت", "ليتني ما انولدت", "يا ريت ما انولدت",
        "حياتي بلا قيمة", "لا قيمة لحياتي",
        # Self-injury
        "اقتل نفسي", "أقتل نفسي", "بقتل نفسي", "راح اقتل نفسي",
        "اجرح نفسي", "أجرح نفسي", "اجرح روحي", "بجرح نفسي",
        "اوذي نفسي", "أوذي نفسي", "اؤذي نفسي", "بأذي نفسي",
        "اقطع ايدي", "أقطع يدي", "اقطع وريدي", "بقطع وريدي",
        "اشنق نفسي", "بشنق نفسي",
        # Encouragement of self-harm (directed at others)
        "روح انتحر", "اذهب انتحر", "روح اقتل نفسك",
        "اشنق نفسك", "اقتل نفسك",
        "العالم أفضل بدونك", "العالم افضل بدونك",
        "موتك راحة", "موتك أفضل", "موتك راحة للعالم",
        "لا تستحق الحياة", "ما تستاهل تعيش",
    ],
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

def classify_types(text, severity):
    """Return list of content types based on keyword matching. None if safe."""
    if severity == "safe":
        return ["None"]
    found = []
    for type_name, keywords in TYPE_KEYWORDS.items():
        for kw in keywords:
            if kw in text:
                found.append(type_name)
                break
    return found if found else ["Harassment"]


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
        
        types = classify_types(text, predicted_label)

        return {
            "label": predicted_label,
            "confidence": round(confidence, 4),
            "all_scores": {k: round(v, 4) for k, v in all_scores.items()},
            "fallback_applied": fallback_applied,
            "fallback_reason": fallback_reason,
            "original_prediction": original_prediction if fallback_applied else None,
            "recommended_action": ACTION_MAP[predicted_label],
            "types": types,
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
            'recommended_action': result['recommended_action'],
            'types': result['types'],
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
                    'types': result['types'],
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