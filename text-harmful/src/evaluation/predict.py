"""
WiQaya Text Model - Prediction Script
======================================
Usage:
    python src/evaluation/predict.py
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
    "type_labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],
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

# ==============================================
# HELPER FUNCTIONS
# ==============================================

def classify_types(text, severity):
    """Return list of content types based on keyword matching. Empty if safe."""
    if severity == "safe":
        return ["None"]
    found = []
    for type_name, keywords in TYPE_KEYWORDS.items():
        for kw in keywords:
            if kw in text:
                found.append(type_name)
                break
    return found if found else ["Harassment"]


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

    types = classify_types(text, predicted_label)

    return {
        "label": predicted_label,
        "confidence": confidence,
        "all_scores": all_scores,
        "fallback_reason": fallback_reason,
        "types": types,
    }


def print_result(text, result):
    """Print prediction result in a formatted way."""
    print("\n" + "=" * 50)
    print(f"Text: {text}")
    print("-" * 50)
    print(f"Prediction: {result['label'].upper()}")
    print(f"Confidence: {result['confidence']:.2%}")
    print(f"Types: {', '.join(result['types'])}")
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
