"""
WiQaya - Type Model Training
==============================
Fine-tunes MARBERT to classify harmful Arabic text by content type:
    Violence / Harassment / Hate / Sexual / Selfharm

ROLE IN THE PIPELINE:
    This is the second model in the two-model pipeline. It only runs when the level
    model has already determined that the text is harmful (not safe). Its job is to
    answer "what kind of harm?" so the system can categorize incidents on the dashboard.

WHY TRAIN ON KEYWORDS INSTEAD OF FULL SENTENCES?
    The type dataset contains Arabic keywords (individual words or short phrases),
    not complete sentences. This is an intentional design choice:
      - Full sentences include context words (e.g., "I saw violence in the news today")
        that might mislead the model into associating innocent context with harm types.
      - Keywords strip the context and teach the model what makes content harmful
        at the word level, regardless of surrounding sentence structure.
      - It also makes dataset creation faster — labeling keywords is quicker than
        writing and labeling full harmful sentences.

DATASET:
    1,019 Arabic keywords labeled with one of the 5 harm types.
    Small but focused — the level model handles the "is it harmful?" question;
    this model only needs to know "what type of harm are these words?".

WHY THE SAME BASE MODEL (MARBERT)?
    Consistency: both models use the same tokenizer and embedding space,
    making the pipeline simpler. MARBERT's Arabic tweet pre-training is
    equally relevant for keywords as it is for full sentences.

Usage:
    python src/training/train_type.py
"""

import os
import torch
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.utils.class_weight import compute_class_weight
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer,
    EarlyStoppingCallback
)
from datasets import Dataset

# ==============================================
# CONFIGURATION
# ==============================================

CONFIG = {
    # Same base model as the level model — MARBERT pre-trained on 1B Arabic tweets
    "model_name": "UBC-NLP/MARBERT",

    # Keyword dataset: 1,019 Arabic words/phrases, one label each
    "data_path": "data/type_dataset.csv",
    "text_column": "text",
    "label_column": "type",

    # 5 harm categories — the type model outputs exactly one of these
    # In the API, the level model can output multiple types; here training is single-label
    "labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],

    # 128 tokens — more than enough for individual keywords
    "max_length": 128,

    # Hyperparameters — same as level model for consistency
    "batch_size": 16,
    "epochs": 5,
    "learning_rate": 2e-5,    # small LR to preserve MARBERT's pre-learned Arabic knowledge
    "warmup_ratio": 0.1,      # gradual LR warmup for stable early training
    "weight_decay": 0.01,     # regularization to prevent overfitting on small dataset

    # Class weights handle any imbalance across the 5 harm categories
    "use_class_weights": True,

    # 80/20 split, stratified to keep category ratios equal in train and val
    "test_size": 0.2,
    "random_seed": 42,
    "output_dir": "models/type-model",
    "save_best_only": True,
}

# ==============================================
# HELPERS
# ==============================================

def get_project_root():
    """Navigate up 2 levels: training/ → src/ → Text/"""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.dirname(os.path.dirname(current_dir))


def load_dataset(config):
    """
    Load the keyword CSV and map string labels to integer IDs.
    Prints distribution to check for class imbalance.
    """
    print(f"\n[1/6] Loading dataset: {config['data_path']}")
    df = pd.read_csv(config["data_path"])
    print(f"      Total samples: {len(df):,}")

    # Map: Violence=0, Harassment=1, Hate=2, Sexual=3, Selfharm=4
    label2id = {label: i for i, label in enumerate(config["labels"])}
    id2label = {i: label for i, label in enumerate(config["labels"])}
    df["label_id"] = df[config["label_column"]].map(label2id)

    print(f"      Label distribution:")
    for label in config["labels"]:
        count = len(df[df[config["label_column"]] == label])
        print(f"        - {label}: {count:,} ({count/len(df)*100:.1f}%)")

    return df, label2id, id2label


def tokenize_data(df, tokenizer, text_column, max_length, tag):
    """
    Convert Arabic keywords into token ID sequences that MARBERT understands.
    Pads short inputs and truncates long ones to a fixed max_length.
    """
    print(f"\n      Tokenizing [{tag}] (max_length={max_length})")

    def tokenize_fn(examples):
        return tokenizer(
            examples[text_column],
            padding="max_length",   # all inputs must be the same length for batching
            truncation=True,
            max_length=max_length
        )

    dataset = Dataset.from_pandas(df[[text_column, "label_id"]])
    dataset = dataset.rename_column("label_id", "labels")
    dataset = dataset.map(tokenize_fn, batched=True)
    dataset = dataset.remove_columns([text_column])
    dataset.set_format("torch")
    return dataset


def compute_metrics(eval_pred):
    """Compute validation accuracy after each epoch — used to pick the best checkpoint."""
    predictions, labels = eval_pred
    predictions = predictions.argmax(axis=-1)
    return {"accuracy": accuracy_score(labels, predictions)}


def calculate_class_weights(df, label_column, labels):
    """
    Compute balanced class weights to handle unequal category sizes.
    Underrepresented categories (e.g. Selfharm) get higher weights so the
    model doesn't ignore them in favor of more frequent types (e.g. Violence).
    """
    label2id = {label: i for i, label in enumerate(labels)}
    y = df[label_column].map(label2id).values
    weights = compute_class_weight(class_weight="balanced", classes=np.array(range(len(labels))), y=y)
    print(f"      Class weights: {dict(zip(labels, [f'{w:.4f}' for w in weights]))}")
    return torch.tensor(weights, dtype=torch.float32)


class WeightedTrainer(Trainer):
    """
    Custom HuggingFace Trainer with class-weighted CrossEntropyLoss.
    Penalizes the model more for misclassifying minority harm types,
    ensuring rare categories like Selfharm are learned properly.
    """

    def __init__(self, class_weights=None, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.class_weights = class_weights

    def compute_loss(self, model, inputs, return_outputs=False, **kwargs):
        labels = inputs.pop("labels")
        outputs = model(**inputs)
        weight = self.class_weights.to(outputs.logits.device) if self.class_weights is not None else None
        loss = torch.nn.CrossEntropyLoss(weight=weight)(outputs.logits, labels.long())
        return (loss, outputs) if return_outputs else loss

# ==============================================
# MAIN TRAINING FUNCTION
# ==============================================

def train():
    project_root = get_project_root()
    os.chdir(project_root)

    print("=" * 60)
    print("WiQaya - Type Model Training")
    print("=" * 60)
    print(f"Device: {'CUDA (' + torch.cuda.get_device_name(0) + ')' if torch.cuda.is_available() else 'CPU'}")

    # STEP 1: Load keyword dataset
    df, label2id, id2label = load_dataset(CONFIG)

    # STEP 2: Stratified train/validation split
    # With only 1,019 samples, a stratified split is critical to ensure
    # all 5 categories appear in both train and validation sets
    print(f"\n[3/6] Splitting data")
    train_df, val_df = train_test_split(
        df,
        test_size=CONFIG["test_size"],
        random_state=CONFIG["random_seed"],
        stratify=df["label_id"]
    )
    print(f"      Train: {len(train_df):,}  |  Val: {len(val_df):,}")

    # STEP 3: Load MARBERT tokenizer and tokenize keywords
    print(f"\n[4/6] Loading tokenizer and model")
    tokenizer = AutoTokenizer.from_pretrained(CONFIG["model_name"])
    train_dataset = tokenize_data(train_df, tokenizer, CONFIG["text_column"], CONFIG["max_length"], "train")
    val_dataset   = tokenize_data(val_df,   tokenizer, CONFIG["text_column"], CONFIG["max_length"], "val")

    # STEP 4: Load MARBERT with a new 5-class classification head
    # The pre-trained MARBERT body is kept; only the head is randomly initialized
    # and will be trained from scratch on our keyword dataset
    model = AutoModelForSequenceClassification.from_pretrained(
        CONFIG["model_name"],
        num_labels=len(CONFIG["labels"]),
        label2id=label2id,
        id2label=id2label
    )

    # STEP 5: Compute class weights to compensate for category imbalance
    class_weights = calculate_class_weights(train_df, CONFIG["label_column"], CONFIG["labels"]) \
        if CONFIG["use_class_weights"] else None

    # STEP 6: Configure training
    print(f"\n[5/6] Setting up training")
    training_args = TrainingArguments(
        output_dir=CONFIG["output_dir"],
        eval_strategy="epoch",              # validate after each epoch
        save_strategy="epoch",              # save checkpoint after each epoch
        learning_rate=CONFIG["learning_rate"],
        per_device_train_batch_size=CONFIG["batch_size"],
        per_device_eval_batch_size=CONFIG["batch_size"],
        num_train_epochs=CONFIG["epochs"],
        warmup_ratio=CONFIG["warmup_ratio"],
        weight_decay=CONFIG["weight_decay"],
        load_best_model_at_end=CONFIG["save_best_only"],  # restore best checkpoint at end
        metric_for_best_model="accuracy",
        greater_is_better=True,
        logging_dir=f"{CONFIG['output_dir']}/logs",
        logging_steps=100,
        report_to="none",
        seed=CONFIG["random_seed"],
        save_safetensors=False,
    )

    # STEP 7: WeightedTrainer with early stopping (patience=2 epochs)
    trainer = WeightedTrainer(
        class_weights=class_weights,
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        compute_metrics=compute_metrics,
        callbacks=[EarlyStoppingCallback(early_stopping_patience=2)]
    )

    # STEP 8: Train the model
    print(f"\n[6/6] Training...")
    trainer.train()

    # Save final model and tokenizer together — these two files are all
    # that's needed to load the model for inference in api_text.py
    final_path = f"{CONFIG['output_dir']}/final"
    trainer.save_model(final_path)
    tokenizer.save_pretrained(final_path)
    print(f"\nModel saved: {final_path}")

    # STEP 9: Evaluate with full classification report and confusion matrix
    # Per-class F1 scores reveal whether all 5 types are learned well,
    # or if any category is being systematically missed
    predictions = trainer.predict(val_dataset)
    preds = predictions.predictions.argmax(axis=-1)
    print(f"\n{classification_report(predictions.label_ids, preds, target_names=CONFIG['labels'], digits=4)}")

    cm = confusion_matrix(predictions.label_ids, preds)
    print("Confusion Matrix:")
    print(f"{'':>12} " + " ".join(f"{l:>12}" for l in CONFIG["labels"]))
    for i, label in enumerate(CONFIG["labels"]):
        print(f"{label:>12} " + " ".join(f"{cm[i][j]:>12}" for j in range(len(CONFIG["labels"]))))


if __name__ == "__main__":
    train()
