"""
WiQaya - Level Model Training
==============================
Fine-tunes MARBERT to classify Arabic text by severity level:
    safe / low / medium / high

WHAT IS FINE-TUNING?
    MARBERT is a large language model already pre-trained on 1 billion Arabic tweets.
    It understands Arabic grammar, slang, and dialectal text. Fine-tuning adds a new
    classification head on top and trains it on our labeled dataset so the model
    learns our specific 4-level severity scale — without training from scratch.

WHY MARBERT? (not AraBERT or mBERT)
    MARBERT (UBC-NLP/MARBERT) was pre-trained specifically on Arabic Twitter data,
    which matches our use case exactly: Saudi dialect, informal language, short posts.
    AraBERT focuses on formal Arabic; mBERT spreads across 104 languages.
    MARBERT gives the best out-of-the-box Arabic social media understanding.

DATASET:
    ~11,643 Arabic sentences labeled with one of: safe, low, medium, high
    Collected and manually annotated to cover a wide range of harmful content.

CLASS IMBALANCE PROBLEM:
    Most real-world text is safe. Without correction, the model would just learn
    to predict "safe" for everything and achieve 80%+ accuracy while being useless.
    Solution: class weights give higher loss penalty for misclassifying rare classes
    (medium, high) — forcing the model to learn them properly.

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
# All training hyperparameters and paths in one place for easy tuning
# ==============================================

CONFIG = {
    # MARBERT — BERT-based model pre-trained on 1 billion Arabic tweets
    # Loaded from HuggingFace Hub on first run, cached locally afterward
    "model_name": "UBC-NLP/MARBERT",

    # Our labeled dataset: ~11,643 Arabic sentences
    "data_path": "data/level_dataset.csv",
    "text_column": "text",
    "label_column": "risk_level",

    # 4 severity levels — ordered from least to most harmful
    # The integer IDs (safe=0, low=1, medium=2, high=3) are what the model outputs
    "labels": ["safe", "low", "medium", "high"],

    # 128 tokens covers virtually all tweets and short social media posts
    # Longer texts are truncated — very rare for our use case
    "max_length": 128,

    # TRAINING HYPERPARAMETERS
    "batch_size": 16,
    "epochs": 5,
    "learning_rate": 2e-5,    # small learning rate for fine-tuning — avoids
                               # overwriting MARBERT's pre-learned Arabic knowledge
    "warmup_ratio": 0.1,      # gradually increase LR for first 10% of training
                               # stabilizes early training before reaching full LR
    "weight_decay": 0.01,     # L2 regularization — prevents overfitting on small datasets

    # CLASS WEIGHTS — solve the class imbalance problem
    # Without this: model learns to predict "safe" for everything (high accuracy, useless)
    # With this: model pays more attention to rare but important classes (medium, high)
    "use_class_weights": True,

    # 80% training, 20% validation
    # Stratified split = same class proportions in both train and val sets
    "test_size": 0.2,
    "random_seed": 42,

    # Model is saved after each epoch; only the best (highest val accuracy) is kept
    "output_dir": "models/level-model",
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
    Load the labeled CSV and convert string labels to integer IDs.
    Prints label distribution so we can see the class imbalance at a glance.
    """
    print(f"\n[1/6] Loading dataset: {config['data_path']}")
    df = pd.read_csv(config["data_path"])
    print(f"      Total samples: {len(df):,}")

    # Map string labels → integers: safe=0, low=1, medium=2, high=3
    # The model outputs integers; we map them back to strings during evaluation
    label2id = {label: i for i, label in enumerate(config["labels"])}
    id2label = {i: label for i, label in enumerate(config["labels"])}
    df["label_id"] = df[config["label_column"]].map(label2id)

    # Remove rows with unrecognized labels (data cleaning)
    before = len(df)
    df = df.dropna(subset=["label_id"])
    dropped = before - len(df)
    if dropped:
        print(f"      Dropped {dropped} rows with unrecognized labels")

    # Print distribution to visualize the class imbalance problem
    print(f"      Label distribution:")
    for label in config["labels"]:
        count = len(df[df[config["label_column"]] == label])
        print(f"        - {label}: {count:,} ({count/len(df)*100:.1f}%)")

    return df, label2id, id2label


def tokenize_data(df, tokenizer, text_column, max_length, tag):
    """
    Convert raw Arabic text into token IDs that MARBERT understands.

    Tokenization steps:
      1. Split text into subword tokens (MARBERT's vocabulary)
      2. Convert tokens to integer IDs
      3. Pad short texts to max_length (so batches have uniform size)
      4. Truncate long texts at max_length
    """
    print(f"\n      Tokenizing [{tag}] (max_length={max_length})")

    def tokenize_fn(examples):
        return tokenizer(
            examples[text_column],
            padding="max_length",   # pad all sequences to the same length
            truncation=True,        # cut off any text longer than max_length
            max_length=max_length
        )

    dataset = Dataset.from_pandas(df[[text_column, "label_id"]])
    dataset = dataset.rename_column("label_id", "labels")   # HuggingFace expects "labels"
    dataset = dataset.map(tokenize_fn, batched=True)
    dataset = dataset.remove_columns([text_column])   # model doesn't need raw text
    dataset.set_format("torch")   # return PyTorch tensors instead of Python lists
    return dataset


def compute_metrics(eval_pred):
    """
    Called automatically after each epoch to measure validation accuracy.
    The Trainer uses this metric to decide which checkpoint is the "best".
    """
    predictions, labels = eval_pred
    predictions = predictions.argmax(axis=-1)   # convert logits → class indices
    return {"accuracy": accuracy_score(labels, predictions)}


def calculate_class_weights(df, label_column, labels):
    """
    Compute class weights using sklearn's 'balanced' strategy.

    The 'balanced' formula: weight[i] = total_samples / (n_classes * count[i])
    Result: minority classes (medium, high) get higher weights than majority (safe).
    During training, misclassifying a 'high' sample costs more than misclassifying
    a 'safe' sample — forcing the model to focus on learning rare classes.
    """
    label2id = {label: i for i, label in enumerate(labels)}
    y = df[label_column].map(label2id).values
    weights = compute_class_weight(class_weight="balanced", classes=np.array(range(len(labels))), y=y)
    print(f"      Class weights: {dict(zip(labels, [f'{w:.4f}' for w in weights]))}")
    return torch.tensor(weights, dtype=torch.float32)


class WeightedTrainer(Trainer):
    """
    Custom HuggingFace Trainer that injects class weights into the loss function.

    The standard CrossEntropyLoss treats all classes equally.
    By passing class weights, we make the loss larger for misclassifying
    rare classes — this pushes the model to learn medium and high severity
    instead of just defaulting to safe.

    All other Trainer functionality (evaluation, checkpointing, early stopping)
    is inherited unchanged from the base class.
    """

    def __init__(self, class_weights=None, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.class_weights = class_weights

    def compute_loss(self, model, inputs, return_outputs=False, **kwargs):
        labels = inputs.pop("labels")
        outputs = model(**inputs)
        # Move weights to the same device as the model (GPU or CPU)
        weight = self.class_weights.to(outputs.logits.device) if self.class_weights is not None else None
        loss = torch.nn.CrossEntropyLoss(weight=weight)(outputs.logits, labels.long())
        return (loss, outputs) if return_outputs else loss

# ==============================================
# MAIN TRAINING FUNCTION
# Step-by-step walkthrough of the full training process
# ==============================================

def train():
    project_root = get_project_root()
    os.chdir(project_root)   # set working directory so relative paths work

    print("=" * 60)
    print("WiQaya - Level Model Training")
    print("=" * 60)
    print(f"Device: {'CUDA (' + torch.cuda.get_device_name(0) + ')' if torch.cuda.is_available() else 'CPU'}")

    # STEP 1: Load and inspect the labeled dataset
    df, label2id, id2label = load_dataset(CONFIG)

    # STEP 2: Split into training and validation sets
    # Stratified split ensures each split has the same class proportions,
    # preventing a situation where the validation set has no 'high' severity examples
    print(f"\n[3/6] Splitting data")
    train_df, val_df = train_test_split(
        df,
        test_size=CONFIG["test_size"],
        random_state=CONFIG["random_seed"],
        stratify=df["label_id"]   # preserve class ratios in both splits
    )
    print(f"      Train: {len(train_df):,}  |  Val: {len(val_df):,}")

    # STEP 3: Load MARBERT tokenizer and convert raw text → token IDs
    print(f"\n[4/6] Loading tokenizer and model")
    tokenizer = AutoTokenizer.from_pretrained(CONFIG["model_name"])
    train_dataset = tokenize_data(train_df, tokenizer, CONFIG["text_column"], CONFIG["max_length"], "train")
    val_dataset   = tokenize_data(val_df,   tokenizer, CONFIG["text_column"], CONFIG["max_length"], "val")

    # STEP 4: Load MARBERT with a new 4-class classification head
    # num_labels=4 replaces MARBERT's pre-trained head with a fresh one for our task.
    # The rest of the model weights (learned from 1B tweets) are preserved.
    model = AutoModelForSequenceClassification.from_pretrained(
        CONFIG["model_name"],
        num_labels=len(CONFIG["labels"]),
        label2id=label2id,
        id2label=id2label
    )

    # STEP 5: Calculate class weights to address imbalanced data
    class_weights = calculate_class_weights(train_df, CONFIG["label_column"], CONFIG["labels"]) \
        if CONFIG["use_class_weights"] else None

    # STEP 6: Configure the HuggingFace Trainer
    print(f"\n[5/6] Setting up training")
    training_args = TrainingArguments(
        output_dir=CONFIG["output_dir"],
        eval_strategy="epoch",              # evaluate on val set after every epoch
        save_strategy="epoch",              # save a checkpoint after every epoch
        learning_rate=CONFIG["learning_rate"],
        per_device_train_batch_size=CONFIG["batch_size"],
        per_device_eval_batch_size=CONFIG["batch_size"],
        num_train_epochs=CONFIG["epochs"],
        warmup_ratio=CONFIG["warmup_ratio"],
        weight_decay=CONFIG["weight_decay"],
        load_best_model_at_end=CONFIG["save_best_only"],  # restore best checkpoint when done
        metric_for_best_model="accuracy",
        greater_is_better=True,
        logging_dir=f"{CONFIG['output_dir']}/logs",
        logging_steps=100,
        report_to="none",                   # disable W&B / TensorBoard reporting
        seed=CONFIG["random_seed"],
        save_safetensors=False,             # save as pytorch_model.bin for compatibility
    )

    # STEP 7: Create WeightedTrainer with early stopping
    # Early stopping: stop training if val accuracy doesn't improve for 2 consecutive epochs
    # This prevents overfitting and saves training time
    trainer = WeightedTrainer(
        class_weights=class_weights,
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        compute_metrics=compute_metrics,
        callbacks=[EarlyStoppingCallback(early_stopping_patience=2)]
    )

    # STEP 8: Run training
    print(f"\n[6/6] Training...")
    trainer.train()

    # Save the final model weights and tokenizer together in one directory.
    # This is everything needed to load the model later for inference.
    final_path = f"{CONFIG['output_dir']}/final"
    trainer.save_model(final_path)
    tokenizer.save_pretrained(final_path)
    print(f"\nModel saved: {final_path}")

    # STEP 9: Final evaluation — detailed per-class metrics
    # F1 score per class shows how well the model handles each severity level.
    # Confusion matrix shows which classes the model confuses with each other.
    predictions = trainer.predict(val_dataset)
    preds = predictions.predictions.argmax(axis=-1)
    print(f"\n{classification_report(predictions.label_ids, preds, target_names=CONFIG['labels'], digits=4)}")

    # Confusion matrix rows = true labels, columns = predicted labels
    # Diagonal = correct predictions; off-diagonal = errors
    cm = confusion_matrix(predictions.label_ids, preds)
    print("Confusion Matrix:")
    print(f"{'':>10} " + " ".join(f"{l:>10}" for l in CONFIG["labels"]))
    for i, label in enumerate(CONFIG["labels"]):
        print(f"{label:>10} " + " ".join(f"{cm[i][j]:>10}" for j in range(len(CONFIG["labels"]))))


if __name__ == "__main__":
    train()
