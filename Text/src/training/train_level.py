"""
WiQaya - Level Model Training
==============================
Fine-tunes MARBERT to classify Arabic text by severity:
    safe / low / medium / high

MARBERT is a BERT-based model pre-trained on 1 billion Arabic tweets,
making it ideal for understanding informal Arabic and dialectal text.

Usage:
    python src/training/train_level.py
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
# All training settings in one place for easy tuning
# ==============================================

CONFIG = {
    # Base model: MARBERT — pre-trained on 1B Arabic tweets
    "model_name": "UBC-NLP/MARBERT",

    # Training data: ~11,643 Arabic sentences labeled by severity
    "data_path": "data/level_dataset.csv",
    "text_column": "text",
    "label_column": "risk_level",

    # 4 severity levels — ordered from least to most harmful
    "labels": ["safe", "low", "medium", "high"],

    # Tokenizer cuts off at 128 tokens (enough for tweets/short posts)
    "max_length": 128,

    # Training hyperparameters
    "batch_size": 16,
    "epochs": 5,
    "learning_rate": 2e-5,     # small LR for fine-tuning (avoids overwriting pre-trained weights)
    "warmup_ratio": 0.1,       # gradual LR warmup to stabilize early training
    "weight_decay": 0.01,      # regularization to prevent overfitting

    # Class weights help the model treat minority classes (medium, high) fairly
    # Without this, the model would just predict "safe" most of the time
    "use_class_weights": True,

    # 80% training, 20% validation — stratified to keep class ratios equal
    "test_size": 0.2,
    "random_seed": 42,

    # Save the best checkpoint (by validation accuracy) as the final model
    "output_dir": "models/level-model",
    "save_best_only": True,
}

# ==============================================
# HELPERS
# ==============================================

def get_project_root():
    # Navigate up 2 levels: evaluation/ -> src/ -> Text/
    current_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.dirname(os.path.dirname(current_dir))


def load_dataset(config):
    print(f"\n[1/6] Loading dataset: {config['data_path']}")
    df = pd.read_csv(config["data_path"])
    print(f"      Total samples: {len(df):,}")

    # Map string labels to integers: safe=0, low=1, medium=2, high=3
    label2id = {label: i for i, label in enumerate(config["labels"])}
    id2label = {i: label for i, label in enumerate(config["labels"])}
    df["label_id"] = df[config["label_column"]].map(label2id)

    # Remove any rows with labels not in our 4 classes
    before = len(df)
    df = df.dropna(subset=["label_id"])
    dropped = before - len(df)
    if dropped:
        print(f"      Dropped {dropped} rows with unrecognized labels")

    print(f"      Label distribution:")
    for label in config["labels"]:
        count = len(df[df[config["label_column"]] == label])
        print(f"        - {label}: {count:,} ({count/len(df)*100:.1f}%)")

    return df, label2id, id2label


def tokenize_data(df, tokenizer, text_column, max_length, tag):
    """Convert raw Arabic text into token IDs that MARBERT understands."""
    print(f"\n      Tokenizing [{tag}] (max_length={max_length})")

    def tokenize_fn(examples):
        return tokenizer(
            examples[text_column],
            padding="max_length",   # pad short texts to max_length
            truncation=True,        # cut long texts at max_length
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
    Give higher weight to underrepresented classes (medium, high).
    This prevents the model from being biased toward the majority class (safe).
    """
    label2id = {label: i for i, label in enumerate(labels)}
    y = df[label_column].map(label2id).values
    weights = compute_class_weight(class_weight="balanced", classes=np.array(range(len(labels))), y=y)
    print(f"      Class weights: {dict(zip(labels, [f'{w:.4f}' for w in weights]))}")
    return torch.tensor(weights, dtype=torch.float32)


class WeightedTrainer(Trainer):
    """
    Custom HuggingFace Trainer that applies class weights to the loss function.
    Higher loss for misclassifying rare classes (medium, high) = model learns them better.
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
    print("WiQaya - Level Model Training")
    print("=" * 60)
    print(f"Device: {'CUDA (' + torch.cuda.get_device_name(0) + ')' if torch.cuda.is_available() else 'CPU'}")

    # Step 1: Load and prepare the dataset
    df, label2id, id2label = load_dataset(CONFIG)

    # Step 2: Split into training and validation sets
    print(f"\n[3/6] Splitting data")
    train_df, val_df = train_test_split(
        df,
        test_size=CONFIG["test_size"],
        random_state=CONFIG["random_seed"],
        stratify=df["label_id"]   # keeps same class ratio in both splits
    )
    print(f"      Train: {len(train_df):,}  |  Val: {len(val_df):,}")

    # Step 3: Load MARBERT tokenizer and convert text to tokens
    print(f"\n[4/6] Loading tokenizer and model")
    tokenizer = AutoTokenizer.from_pretrained(CONFIG["model_name"])
    train_dataset = tokenize_data(train_df, tokenizer, CONFIG["text_column"], CONFIG["max_length"], "train")
    val_dataset   = tokenize_data(val_df,   tokenizer, CONFIG["text_column"], CONFIG["max_length"], "val")

    # Step 4: Load MARBERT with a new 4-class classification head on top
    model = AutoModelForSequenceClassification.from_pretrained(
        CONFIG["model_name"],
        num_labels=len(CONFIG["labels"]),
        label2id=label2id,
        id2label=id2label
    )

    # Step 5: Calculate class weights to handle imbalanced data
    class_weights = calculate_class_weights(train_df, CONFIG["label_column"], CONFIG["labels"]) \
        if CONFIG["use_class_weights"] else None

    # Step 6: Configure training
    print(f"\n[5/6] Setting up training")
    training_args = TrainingArguments(
        output_dir=CONFIG["output_dir"],
        eval_strategy="epoch",              # evaluate on validation set after each epoch
        save_strategy="epoch",              # save a checkpoint after each epoch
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
        save_safetensors=False,             # save as pytorch_model.bin for compatibility
    )

    # Step 7: Create trainer with class weights and early stopping
    trainer = WeightedTrainer(
        class_weights=class_weights,
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        compute_metrics=compute_metrics,
        callbacks=[EarlyStoppingCallback(early_stopping_patience=2)]  # stop if no improvement for 2 epochs
    )

    # Step 8: Train
    print(f"\n[6/6] Training...")
    trainer.train()

    # Save the final model and tokenizer together
    final_path = f"{CONFIG['output_dir']}/final"
    trainer.save_model(final_path)
    tokenizer.save_pretrained(final_path)
    print(f"\nModel saved: {final_path}")

    # Step 9: Final evaluation — per-class F1 scores and confusion matrix
    predictions = trainer.predict(val_dataset)
    preds = predictions.predictions.argmax(axis=-1)
    print(f"\n{classification_report(predictions.label_ids, preds, target_names=CONFIG['labels'], digits=4)}")

    cm = confusion_matrix(predictions.label_ids, preds)
    print("Confusion Matrix:")
    print(f"{'':>10} " + " ".join(f"{l:>10}" for l in CONFIG["labels"]))
    for i, label in enumerate(CONFIG["labels"]):
        print(f"{label:>10} " + " ".join(f"{cm[i][j]:>10}" for j in range(len(CONFIG["labels"]))))


if __name__ == "__main__":
    train()
