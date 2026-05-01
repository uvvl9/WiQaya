"""
WiQaya - Type Model Training
==============================
Fine-tunes MARBERT to classify harmful Arabic text by type:
    Violence / Harassment / Hate / Sexual / Selfharm

Training data is Arabic keywords (not full sentences) — this is intentional.
Full sentences would cause the model to associate innocent context words with harm.
By training on keywords, the model learns what makes content harmful regardless of context.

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

    # Training data: 1,019 Arabic keywords labeled by harm type
    "data_path": "data/type_dataset.csv",
    "text_column": "text",
    "label_column": "type",

    # 5 harm categories — a post can belong to multiple types
    "labels": ["Violence", "Harassment", "Hate", "Sexual", "Selfharm"],

    "max_length": 128,
    "batch_size": 16,
    "epochs": 5,
    "learning_rate": 2e-5,
    "warmup_ratio": 0.1,
    "weight_decay": 0.01,

    # Class weights to handle any imbalance across the 5 categories
    "use_class_weights": True,

    "test_size": 0.2,
    "random_seed": 42,
    "output_dir": "models/type-model",
    "save_best_only": True,
}

# ==============================================
# HELPERS
# ==============================================

def get_project_root():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.dirname(os.path.dirname(current_dir))


def load_dataset(config):
    print(f"\n[1/6] Loading dataset: {config['data_path']}")
    df = pd.read_csv(config["data_path"])
    print(f"      Total samples: {len(df):,}")

    # Map string labels to integers: Violence=0, Harassment=1, Hate=2, Sexual=3, Selfharm=4
    label2id = {label: i for i, label in enumerate(config["labels"])}
    id2label = {i: label for i, label in enumerate(config["labels"])}
    df["label_id"] = df[config["label_column"]].map(label2id)

    print(f"      Label distribution:")
    for label in config["labels"]:
        count = len(df[df[config["label_column"]] == label])
        print(f"        - {label}: {count:,} ({count/len(df)*100:.1f}%)")

    return df, label2id, id2label


def tokenize_data(df, tokenizer, text_column, max_length, tag):
    """Convert Arabic keywords into token IDs that MARBERT understands."""
    print(f"\n      Tokenizing [{tag}] (max_length={max_length})")

    def tokenize_fn(examples):
        return tokenizer(
            examples[text_column],
            padding="max_length",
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
    """Called after each epoch to measure validation accuracy."""
    predictions, labels = eval_pred
    predictions = predictions.argmax(axis=-1)
    return {"accuracy": accuracy_score(labels, predictions)}


def calculate_class_weights(df, label_column, labels):
    """
    Give higher weight to underrepresented harm types.
    Ensures the model doesn't ignore rare categories like Selfharm.
    """
    label2id = {label: i for i, label in enumerate(labels)}
    y = df[label_column].map(label2id).values
    weights = compute_class_weight(class_weight="balanced", classes=np.array(range(len(labels))), y=y)
    print(f"      Class weights: {dict(zip(labels, [f'{w:.4f}' for w in weights]))}")
    return torch.tensor(weights, dtype=torch.float32)


class WeightedTrainer(Trainer):
    """
    Custom HuggingFace Trainer with class-weighted loss.
    Penalizes the model more for misclassifying minority harm types.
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

    # Step 1: Load keyword dataset
    df, label2id, id2label = load_dataset(CONFIG)

    # Step 2: Split into train/validation sets
    print(f"\n[3/6] Splitting data")
    train_df, val_df = train_test_split(
        df,
        test_size=CONFIG["test_size"],
        random_state=CONFIG["random_seed"],
        stratify=df["label_id"]
    )
    print(f"      Train: {len(train_df):,}  |  Val: {len(val_df):,}")

    # Step 3: Load MARBERT tokenizer and tokenize
    print(f"\n[4/6] Loading tokenizer and model")
    tokenizer = AutoTokenizer.from_pretrained(CONFIG["model_name"])
    train_dataset = tokenize_data(train_df, tokenizer, CONFIG["text_column"], CONFIG["max_length"], "train")
    val_dataset   = tokenize_data(val_df,   tokenizer, CONFIG["text_column"], CONFIG["max_length"], "val")

    # Step 4: Load MARBERT with a new 5-class classification head
    model = AutoModelForSequenceClassification.from_pretrained(
        CONFIG["model_name"],
        num_labels=len(CONFIG["labels"]),
        label2id=label2id,
        id2label=id2label
    )

    # Step 5: Calculate class weights
    class_weights = calculate_class_weights(train_df, CONFIG["label_column"], CONFIG["labels"]) \
        if CONFIG["use_class_weights"] else None

    # Step 6: Configure training
    print(f"\n[5/6] Setting up training")
    training_args = TrainingArguments(
        output_dir=CONFIG["output_dir"],
        eval_strategy="epoch",
        save_strategy="epoch",
        learning_rate=CONFIG["learning_rate"],
        per_device_train_batch_size=CONFIG["batch_size"],
        per_device_eval_batch_size=CONFIG["batch_size"],
        num_train_epochs=CONFIG["epochs"],
        warmup_ratio=CONFIG["warmup_ratio"],
        weight_decay=CONFIG["weight_decay"],
        load_best_model_at_end=CONFIG["save_best_only"],
        metric_for_best_model="accuracy",
        greater_is_better=True,
        logging_dir=f"{CONFIG['output_dir']}/logs",
        logging_steps=100,
        report_to="none",
        seed=CONFIG["random_seed"],
        save_safetensors=False,
    )

    # Step 7: Create weighted trainer with early stopping
    trainer = WeightedTrainer(
        class_weights=class_weights,
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        compute_metrics=compute_metrics,
        callbacks=[EarlyStoppingCallback(early_stopping_patience=2)]
    )

    # Step 8: Train
    print(f"\n[6/6] Training...")
    trainer.train()

    # Save model and tokenizer
    final_path = f"{CONFIG['output_dir']}/final"
    trainer.save_model(final_path)
    tokenizer.save_pretrained(final_path)
    print(f"\nModel saved: {final_path}")

    # Step 9: Final evaluation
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
