"""
WiQaya - Combine Datasets Script
=================================
Combines 3 datasets into one unified dataset with risk_level.

Mapping:
- safe: none, neutral, positive
- low: negative, discredit
- medium: stereotyping & objectification
- high: damning

Author: WiQaya Project
"""

import os
import pandas as pd
from collections import Counter

# ==============================================
# CONFIGURATION
# ==============================================

CONFIG = {
    "input_files": {
        "hatetweets": "data/raw/annotated-hatetweets-4-classes_train.csv",
        "sarcasm": "data/raw/ArSarcasm_train.csv",
        "misogyny": "data/raw/let-mi_train_part.csv",
        "harmful": "data/raw/harmful_samples.csv",
        "harmful_extra": "data/raw/harmful_samples_extra.csv",
        "harmful_extra2": "data/raw/harmful_samples_extra2.csv",
        "harmful_extra3": "data/raw/harmful_samples_extra3.csv",
        "harmful_extra4": "data/raw/harmful_samples_extra4.csv",
    },
    "output_file": "data/processed/combined_dataset.csv",
}

# ==============================================
# HELPER FUNCTIONS
# ==============================================

def get_project_root():
    """Get the project root directory."""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(os.path.dirname(current_dir))
    return project_root


def process_hatetweets(filepath):
    """
    Process annotated-hatetweets-4-classes_train.csv

    Columns: tweet_id, new_tweet_content, Label
    Labels: neutral, positive, negative

    Mapping:
    - neutral → safe
    - positive → safe
    - negative → low
    """
    print(f"\n[1/3] Processing: {filepath}")

    df = pd.read_csv(filepath)
    print(f"      Original rows: {len(df)}")

    # Rename columns
    df = df.rename(columns={"new_tweet_content": "text", "Label": "original_label"})

    # Keep only text and label
    df = df[["text", "original_label"]].copy()

    # Remove empty texts
    df = df.dropna(subset=["text"])
    df = df[df["text"].str.strip() != ""]

    # Map to risk level
    label_mapping = {
        "neutral": "safe",
        "positive": "safe",
        "negative": "low"
    }
    df["risk_level"] = df["original_label"].map(label_mapping)

    # Remove unmapped
    df = df.dropna(subset=["risk_level"])

    print(f"      After cleaning: {len(df)}")
    print(f"      Distribution: {dict(Counter(df['risk_level']))}")

    return df[["text", "risk_level"]]


def process_sarcasm(filepath):
    """
    Process ArSarcasm_train.csv

    Columns: dialect, sarcasm, sentiment, original_sentiment, tweet, source
    Labels: sarcasm (True/False), sentiment (positive/negative/neutral)

    Mapping (based on sentiment):
    - positive → safe
    - neutral → safe
    - negative → low
    """
    print(f"\n[2/3] Processing: {filepath}")

    df = pd.read_csv(filepath)
    print(f"      Original rows: {len(df)}")

    # Rename columns
    df = df.rename(columns={"tweet": "text", "sentiment": "original_label"})

    # Keep only text and label
    df = df[["text", "original_label"]].copy()

    # Remove empty texts
    df = df.dropna(subset=["text"])
    df = df[df["text"].str.strip() != ""]

    # Map to risk level
    label_mapping = {
        "positive": "safe",
        "neutral": "safe",
        "negative": "low"
    }
    df["risk_level"] = df["original_label"].map(label_mapping)

    # Remove unmapped
    df = df.dropna(subset=["risk_level"])

    print(f"      After cleaning: {len(df)}")
    print(f"      Distribution: {dict(Counter(df['risk_level']))}")

    return df[["text", "risk_level"]]


def process_misogyny(filepath):
    """
    Process let-mi_train_part.csv

    Columns: text, category, misogyny, target
    Labels: discredit, none, damning, stereotyping & objectification

    Mapping:
    - none → safe
    - discredit → low
    - stereotyping & objectification → medium
    - damning → high
    """
    print(f"\n[3/3] Processing: {filepath}")

    df = pd.read_csv(filepath)
    print(f"      Original rows: {len(df)}")

    # Rename columns
    df = df.rename(columns={"category": "original_label"})

    # Keep only text and label
    df = df[["text", "original_label"]].copy()

    # Remove empty texts
    df = df.dropna(subset=["text"])
    df = df[df["text"].str.strip() != ""]

    # Map to risk level
    label_mapping = {
        "none": "safe",
        "discredit": "low",
        "stereotyping & objectification": "medium",
        "damning": "high"
    }
    df["risk_level"] = df["original_label"].map(label_mapping)

    # Remove unmapped
    df = df.dropna(subset=["risk_level"])

    print(f"      After cleaning: {len(df)}")
    print(f"      Distribution: {dict(Counter(df['risk_level']))}")

    return df[["text", "risk_level"]]


def process_harmful(filepath):
    """
    Process arabic_harmful_dataset_10000.csv

    Columns: text, risk_level
    Labels: High, Medium

    Mapping:
    - High → high (lowercase)
    - Medium → medium (lowercase)
    """
    print(f"\n[4+/5] Processing: {filepath}")

    df = pd.read_csv(filepath)
    print(f"      Original rows: {len(df)}")

    # Remove empty texts
    df = df.dropna(subset=["text"])
    df = df[df["text"].str.strip() != ""]

    # Convert labels to lowercase
    df["risk_level"] = df["risk_level"].str.lower()

    print(f"      After cleaning: {len(df)}")
    print(f"      Distribution: {dict(Counter(df['risk_level']))}")

    return df[["text", "risk_level"]]


def combine_datasets():
    """Main function to combine all datasets."""

    # Get project root
    project_root = get_project_root()
    os.chdir(project_root)

    print("=" * 50)
    print("WiQaya - Combine Datasets")
    print("=" * 50)

    # Process each dataset
    df_hatetweets = process_hatetweets(CONFIG["input_files"]["hatetweets"])
    df_sarcasm = process_sarcasm(CONFIG["input_files"]["sarcasm"])
    df_misogyny = process_misogyny(CONFIG["input_files"]["misogyny"])
    df_harmful = process_harmful(CONFIG["input_files"]["harmful"])
    df_harmful_extra = process_harmful(CONFIG["input_files"]["harmful_extra"])
    df_harmful_extra2 = process_harmful(CONFIG["input_files"]["harmful_extra2"])
    df_harmful_extra3 = process_harmful(CONFIG["input_files"]["harmful_extra3"])
    df_harmful_extra4 = process_harmful(CONFIG["input_files"]["harmful_extra4"])

    # Combine all
    print("\n" + "=" * 50)
    print("Combining datasets...")

    combined_df = pd.concat([df_hatetweets, df_sarcasm, df_misogyny, df_harmful, df_harmful_extra, df_harmful_extra2, df_harmful_extra3, df_harmful_extra4], ignore_index=True)

    # Remove duplicates based on text
    original_count = len(combined_df)
    combined_df = combined_df.drop_duplicates(subset=["text"])
    duplicates_removed = original_count - len(combined_df)

    print(f"\nTotal rows: {len(combined_df)}")
    print(f"Duplicates removed: {duplicates_removed}")

    # Final distribution
    print("\nFinal Distribution:")
    for label, count in Counter(combined_df["risk_level"]).items():
        percentage = count / len(combined_df) * 100
        print(f"  {label:8}: {count:6} ({percentage:.1f}%)")

    # Save to file
    output_path = CONFIG["output_file"]
    combined_df.to_csv(output_path, index=False)

    print(f"\n Saved to: {output_path}")
    print("=" * 50)

    return combined_df


# ==============================================
# MAIN
# ==============================================

if __name__ == "__main__":
    df = combine_datasets()
