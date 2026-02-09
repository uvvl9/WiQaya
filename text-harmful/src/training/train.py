"""
WiQaya Text Model - Training Script
====================================
Fine-tunes MARBERT for Arabic harmful content classification.

Features:
- Automatic undersampling to balance dataset
- Class weights for imbalanced data
- Saves backup of removed samples

Labels: safe, low, medium, high

Usage:
    python src/training/train.py

Author: WiQaya Project
"""

import os
import sys
import torch
import numpy as np
import pandas as pd
from datetime import datetime
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.utils.class_weight import compute_class_weight
from sklearn.utils import shuffle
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
    # Model
    "model_name": "UBC-NLP/MARBERT",

    # Data
    "data_path": "data/processed/clean_dataset.csv",
    "text_column": "text",
    "label_column": "risk_level",
    "backup_path": "data/processed/removed_samples_backup.csv",

    # Labels
    "labels": ["safe", "low", "medium", "high"],

    # Undersampling (set to None to keep all samples, or disable entirely)
    "undersample": None,  # Dataset is already balanced, no undersampling needed

    # Custom samples are now in create_clean_dataset.py
    "custom_samples": None,

    # Training
    "max_length": 128,
    "batch_size": 16,
    "epochs": 5,
    "learning_rate": 2e-5,
    "warmup_ratio": 0.1,
    "weight_decay": 0.01,

    # Class weights (disabled - was causing model to over-predict high/medium)
    "use_class_weights": False,

    # Split
    "test_size": 0.2,
    "random_seed": 42,

    # Output
    "output_dir": "models/marbert-finetuned",
    "save_best_only": True,
}

# ==============================================
# HELPER FUNCTIONS
# ==============================================

def get_project_root():
    """Get the project root directory."""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(os.path.dirname(current_dir))
    return project_root


def load_dataset(data_path, text_column, label_column, labels):
    """Load and prepare dataset from CSV."""
    print(f"\n[1/6] Loading dataset from: {data_path}")

    df = pd.read_csv(data_path)
    print(f"      Total samples: {len(df):,}")

    # Create label mapping
    label2id = {label: i for i, label in enumerate(labels)}
    id2label = {i: label for i, label in enumerate(labels)}

    # Convert labels to integers
    df["label_id"] = df[label_column].map(label2id)

    # Show distribution
    print(f"      Label distribution:")
    for label in labels:
        count = len(df[df[label_column] == label])
        percentage = (count / len(df)) * 100
        print(f"        - {label}: {count:,} ({percentage:.1f}%)")

    return df, label2id, id2label


def add_custom_samples(df, custom_samples, text_column, label_column, labels):
    """Add custom samples to the dataset."""
    if not custom_samples:
        return df

    print(f"\n      Adding {len(custom_samples)} custom samples...")

    # Create label mapping
    label2id = {label: i for i, label in enumerate(labels)}

    # Create dataframe from custom samples
    custom_df = pd.DataFrame(custom_samples)
    custom_df["label_id"] = custom_df[label_column].map(label2id)

    # Combine with original
    df = pd.concat([df, custom_df], ignore_index=True)

    for sample in custom_samples:
        print(f"        + [{sample['risk_level']}] {sample['text']}")

    return df


def undersample_dataset(df, label_column, target_samples, random_seed, backup_path):
    """Undersample majority classes to target sizes."""
    print(f"\n[2/6] Undersampling dataset")

    if target_samples is None:
        print(f"      Skipping undersampling (disabled)")
        return df

    training_dfs = []
    removed_dfs = []

    labels = ["safe", "low", "medium", "high"]

    for label in labels:
        label_df = df[df[label_column] == label].copy()
        current_count = len(label_df)
        target = target_samples.get(label)

        if target is None or target >= current_count:
            # Keep all samples for this class
            training_dfs.append(label_df)
            print(f"      {label}: Keeping all {current_count:,} samples")
        else:
            # Shuffle and split
            label_df = shuffle(label_df, random_state=random_seed)
            training_dfs.append(label_df.head(target))
            removed_dfs.append(label_df.tail(current_count - target))
            print(f"      {label}: {current_count:,} -> {target:,} (removed {current_count - target:,})")

    # Combine training data
    training_df = pd.concat(training_dfs, ignore_index=True)
    training_df = shuffle(training_df, random_state=random_seed)

    # Save backup of removed samples
    if removed_dfs:
        removed_df = pd.concat(removed_dfs, ignore_index=True)
        removed_df.to_csv(backup_path, index=False)
        print(f"\n      Backup saved: {backup_path}")
        print(f"      Backup samples: {len(removed_df):,}")

    print(f"\n      Final training samples: {len(training_df):,}")

    return training_df


def tokenize_data(df, tokenizer, text_column, max_length, step_num):
    """Tokenize the dataset."""
    print(f"\n[{step_num}/6] Tokenizing data (max_length={max_length})")

    def tokenize_function(examples):
        return tokenizer(
            examples[text_column],
            padding="max_length",
            truncation=True,
            max_length=max_length
        )

    # Convert to Hugging Face Dataset
    dataset = Dataset.from_pandas(df[[text_column, "label_id"]])
    dataset = dataset.rename_column("label_id", "labels")

    # Tokenize
    tokenized_dataset = dataset.map(tokenize_function, batched=True)
    tokenized_dataset = tokenized_dataset.remove_columns([text_column])
    tokenized_dataset.set_format("torch")

    print(f"      Tokenization complete")
    return tokenized_dataset


def compute_metrics(eval_pred):
    """Compute evaluation metrics."""
    predictions, labels = eval_pred
    predictions = predictions.argmax(axis=-1)
    accuracy = accuracy_score(labels, predictions)
    return {"accuracy": accuracy}


def calculate_class_weights(df, label_column, labels):
    """Calculate class weights for imbalanced dataset."""
    print(f"\n      Calculating class weights...")

    # Get label IDs
    label2id = {label: i for i, label in enumerate(labels)}
    y = df[label_column].map(label2id).values

    # Compute balanced class weights
    class_weights = compute_class_weight(
        class_weight="balanced",
        classes=np.array(range(len(labels))),
        y=y
    )

    # Display weights
    print(f"      Class weights:")
    for i, label in enumerate(labels):
        print(f"        - {label}: {class_weights[i]:.4f}")

    return torch.tensor(class_weights, dtype=torch.float32)


class WeightedTrainer(Trainer):
    """Custom Trainer that applies class weights to the loss function."""

    def __init__(self, class_weights=None, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.class_weights = class_weights

    def compute_loss(self, model, inputs, return_outputs=False, **kwargs):
        """Compute weighted cross-entropy loss."""
        labels = inputs.pop("labels")
        outputs = model(**inputs)
        logits = outputs.logits

        # Apply class weights to loss
        if self.class_weights is not None:
            weight = self.class_weights.to(logits.device)
            loss_fn = torch.nn.CrossEntropyLoss(weight=weight)
        else:
            loss_fn = torch.nn.CrossEntropyLoss()

        loss = loss_fn(logits, labels)

        return (loss, outputs) if return_outputs else loss


def train_model(config):
    """Main training function."""

    # Get project root
    project_root = get_project_root()
    os.chdir(project_root)

    print("=" * 60)
    print("WiQaya Text Model - Training")
    print("=" * 60)
    print(f"Model: {config['model_name']}")
    print(f"Device: {'CUDA' if torch.cuda.is_available() else 'CPU'}")
    if torch.cuda.is_available():
        print(f"GPU: {torch.cuda.get_device_name(0)}")
    print("=" * 60)

    # Load dataset
    df, label2id, id2label = load_dataset(
        config["data_path"],
        config["text_column"],
        config["label_column"],
        config["labels"]
    )

    # Add custom samples
    if config.get("custom_samples"):
        df = add_custom_samples(
            df,
            config["custom_samples"],
            config["text_column"],
            config["label_column"],
            config["labels"]
        )

    # Undersample dataset
    df = undersample_dataset(
        df,
        config["label_column"],
        config.get("undersample"),
        config["random_seed"],
        config["backup_path"]
    )

    # Split data
    print(f"\n[3/6] Splitting data")
    train_df, val_df = train_test_split(
        df,
        test_size=config["test_size"],
        random_state=config["random_seed"],
        stratify=df["label_id"]
    )
    print(f"      Train samples: {len(train_df):,}")
    print(f"      Validation samples: {len(val_df):,}")

    # Load tokenizer
    print(f"\n[4/6] Loading MARBERT tokenizer and model")
    tokenizer = AutoTokenizer.from_pretrained(config["model_name"])

    # Tokenize datasets
    train_dataset = tokenize_data(train_df, tokenizer, config["text_column"], config["max_length"], "4a")
    val_dataset = tokenize_data(val_df, tokenizer, config["text_column"], config["max_length"], "4b")

    # Load model
    model = AutoModelForSequenceClassification.from_pretrained(
        config["model_name"],
        num_labels=len(config["labels"]),
        label2id=label2id,
        id2label=id2label
    )
    print(f"      Model loaded successfully")

    # Calculate class weights if enabled
    class_weights = None
    if config.get("use_class_weights", False):
        class_weights = calculate_class_weights(
            train_df,
            config["label_column"],
            config["labels"]
        )

    # Training arguments
    print(f"\n[5/6] Setting up training")
    training_args = TrainingArguments(
        output_dir=config["output_dir"],
        eval_strategy="epoch",
        save_strategy="epoch",
        learning_rate=config["learning_rate"],
        per_device_train_batch_size=config["batch_size"],
        per_device_eval_batch_size=config["batch_size"],
        num_train_epochs=config["epochs"],
        warmup_ratio=config["warmup_ratio"],
        weight_decay=config["weight_decay"],
        load_best_model_at_end=config["save_best_only"],
        metric_for_best_model="accuracy",
        greater_is_better=True,
        logging_dir=f"{config['output_dir']}/logs",
        logging_steps=100,
        report_to="none",
        seed=config["random_seed"],
        save_safetensors=False,
    )

    # Create trainer (with or without class weights)
    if class_weights is not None:
        print(f"      Using WeightedTrainer with class weights")
        trainer = WeightedTrainer(
            class_weights=class_weights,
            model=model,
            args=training_args,
            train_dataset=train_dataset,
            eval_dataset=val_dataset,
            compute_metrics=compute_metrics,
            callbacks=[EarlyStoppingCallback(early_stopping_patience=2)]
        )
    else:
        trainer = Trainer(
            model=model,
            args=training_args,
            train_dataset=train_dataset,
            eval_dataset=val_dataset,
            compute_metrics=compute_metrics,
            callbacks=[EarlyStoppingCallback(early_stopping_patience=2)]
        )

    # Train
    print(f"\n[6/6] Training started")
    print(f"      Epochs: {config['epochs']}")
    print(f"      Batch size: {config['batch_size']}")
    print(f"      Learning rate: {config['learning_rate']}")
    print("-" * 60)

    trainer.train()

    # Save final model
    final_model_path = f"{config['output_dir']}/final"
    trainer.save_model(final_model_path)
    tokenizer.save_pretrained(final_model_path)

    print("-" * 60)
    print(f"\nTraining complete!")
    print(f"Model saved to: {final_model_path}")

    # Final evaluation
    print(f"\nFinal Evaluation:")
    eval_results = trainer.evaluate()
    print(f"Accuracy: {eval_results['eval_accuracy']:.4f}")

    # Detailed evaluation: per-class F1 + confusion matrix
    print(f"\n{'=' * 60}")
    print("Detailed Classification Report")
    print(f"{'=' * 60}")

    predictions = trainer.predict(val_dataset)
    preds = predictions.predictions.argmax(axis=-1)
    true_labels = predictions.label_ids

    print(classification_report(
        true_labels, preds,
        target_names=config["labels"],
        digits=4
    ))

    # Confusion matrix
    cm = confusion_matrix(true_labels, preds)
    print(f"Confusion Matrix:")
    print(f"{'':>10} " + " ".join(f"{l:>8}" for l in config["labels"]) + "  (predicted)")
    for i, label in enumerate(config["labels"]):
        row = " ".join(f"{cm[i][j]:>8}" for j in range(len(config["labels"])))
        print(f"{label:>10} {row}")
    print(f"{'':>10} (actual)")

    return trainer, model, tokenizer


# ==============================================
# MAIN
# ==============================================

if __name__ == "__main__":
    trainer, model, tokenizer = train_model(CONFIG)
