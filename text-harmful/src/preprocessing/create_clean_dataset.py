"""
WiQaya Text Model - Create Clean Dataset
=========================================
Creates a properly labeled dataset from multiple sources.

Sources:
1. L-HSAB (hate speech) - abusive/hate only (no "normal" as safe)
2. Let-Mi (misogyny dataset) - harmful categories only (no "none" as safe)
3. Arabic harmful samples - already labeled high/medium
4. Custom samples - your added words
5. Safe tweets - genuinely safe Arabic tweets from sentiment datasets

Labels: safe, low, medium, high

Usage:
    python src/preprocessing/create_clean_dataset.py

Author: WiQaya Project
"""

import os
import pandas as pd
from sklearn.utils import shuffle

# ==============================================
# CONFIGURATION
# ==============================================

CONFIG = {
    # Output
    "output_path": "data/processed/clean_dataset.csv",

    # Random seed
    "random_seed": 42,

    # Label mapping for Let-Mi dataset (including "none" as safe for same-domain safe data)
    "letmi_mapping": {
        "none": "safe",
        "discredit": "low",
        "stereotyping & objectification": "medium",
        "damning": "high",
    },

    # Label mapping for L-HSAB dataset (including "normal" as safe for same-domain safe data)
    "lhsab_mapping": {
        "normal": "safe",
        "abusive": "low",
        "hate": "high",
    },

    # Safe tweets from arbml: reduced since we now have same-domain safe data from L-HSAB + Let-Mi
    # Set to 0 to use only same-domain safe data, or increase for more diversity
    "safe_tweet_count": 0,

    # Custom high-level samples to add
    "custom_samples": [
        # Your custom words
        {"text": "تعال انيكك", "risk_level": "high", "types": "Sexual"},
        {"text": "انيك مخك",   "risk_level": "high", "types": "Sexual"},
        {"text": "على زبي",    "risk_level": "high", "types": "Sexual"},
        {"text": "مص زبي",     "risk_level": "high", "types": "Sexual"},
        {"text": "اركب عليه",  "risk_level": "high", "types": "Sexual"},
        {"text": "شرموط",      "risk_level": "high", "types": "Sexual|Harassment"},
        {"text": "يا شرموط",   "risk_level": "high", "types": "Sexual|Harassment"},
        {"text": "قحبة",       "risk_level": "high", "types": "Sexual|Harassment"},
        {"text": "يا قحبة",    "risk_level": "high", "types": "Sexual|Harassment"},
        {"text": "نيك",        "risk_level": "high", "types": "Sexual"},
        # Add more custom samples here as needed
    ],
}


# ==============================================
# HELPER FUNCTIONS
# ==============================================

def get_project_root():
    """Get the project root directory."""
    current_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(os.path.dirname(current_dir))
    return project_root


def load_letmi_dataset(file_path, label_mapping):
    """Load and map Let-Mi dataset."""
    print(f"\n   Loading Let-Mi dataset...")

    df = pd.read_csv(file_path)
    print(f"   Raw samples: {len(df):,}")

    # Map category to risk_level
    df["risk_level"] = df["category"].map(label_mapping)

    # Keep only text and risk_level
    df = df[["text", "risk_level"]].copy()

    # Remove unmapped labels
    df = df.dropna(subset=["risk_level"])

    # Show distribution
    print(f"   After mapping:")
    for level in ["safe", "low", "medium", "high"]:
        count = len(df[df["risk_level"] == level])
        if count > 0:
            print(f"     - {level}: {count:,}")

    return df


def load_lhsab_dataset(file_path, label_mapping):
    """Load and map L-HSAB dataset."""
    print(f"\n   Loading L-HSAB dataset...")

    df = pd.read_csv(file_path, encoding='utf-8')
    print(f"   Raw samples: {len(df):,}")

    # Rename columns (Tweet -> text, Class -> category)
    df = df.rename(columns={"Tweet": "text", "Class": "category"})

    # Map category to risk_level
    df["risk_level"] = df["category"].map(label_mapping)

    # Keep only text and risk_level
    df = df[["text", "risk_level"]].copy()

    # Remove unmapped labels
    df = df.dropna(subset=["risk_level"])

    # Show distribution
    print(f"   After mapping:")
    for level in ["safe", "low", "medium", "high"]:
        count = len(df[df["risk_level"] == level])
        if count > 0:
            print(f"     - {level}: {count:,}")

    return df


def load_harmful_samples(folder_path):
    """Load all harmful sample files."""
    print(f"\n   Loading harmful sample files...")

    files = [
        "harmful_samples.csv",
        "harmful_samples_extra.csv",
        "harmful_samples_extra2.csv",
        "harmful_samples_extra3.csv",
        "harmful_samples_extra4.csv",
    ]

    all_dfs = []
    for file in files:
        file_path = os.path.join(folder_path, file)
        if os.path.exists(file_path):
            df = pd.read_csv(file_path)
            all_dfs.append(df)
            print(f"     - {file}: {len(df):,} samples")

    if all_dfs:
        combined = pd.concat(all_dfs, ignore_index=True)
        # Normalize labels to lowercase
        combined["risk_level"] = combined["risk_level"].str.lower()
        return combined

    return pd.DataFrame(columns=["text", "risk_level"])


def load_arabic_harmful_dataset(file_path):
    """Load the arabic_harmful_dataset_10000.csv."""
    print(f"\n   Loading Arabic harmful dataset...")

    if not os.path.exists(file_path):
        print(f"     File not found: {file_path}")
        return pd.DataFrame(columns=["text", "risk_level"])

    df = pd.read_csv(file_path)
    print(f"   Raw samples: {len(df):,}")

    # Normalize labels to lowercase
    df["risk_level"] = df["risk_level"].str.lower()

    # Show distribution
    print(f"   Distribution:")
    for level in df["risk_level"].unique():
        count = len(df[df["risk_level"] == level])
        print(f"     - {level}: {count:,}")

    return df[["text", "risk_level"]]


def add_custom_samples(custom_samples):
    """Convert custom samples to DataFrame."""
    if not custom_samples:
        return pd.DataFrame(columns=["text", "risk_level"])

    print(f"\n   Adding {len(custom_samples)} custom samples...")
    df = pd.DataFrame(custom_samples)
    return df


def load_safe_tweets(file_path, count, random_seed):
    """Load genuinely safe Arabic tweets from safe_tweets.csv."""
    print(f"\n   Loading safe tweets dataset...")

    if not os.path.exists(file_path):
        print(f"     File not found: {file_path}")
        return pd.DataFrame(columns=["text", "risk_level"])

    df = pd.read_csv(file_path)
    print(f"   Available safe tweets: {len(df):,}")

    # Sample the requested amount
    if count < len(df):
        df = df.sample(n=count, random_state=random_seed)
    print(f"   Sampled: {len(df):,} tweets")

    # Add risk_level column
    df["risk_level"] = "safe"

    return df[["text", "risk_level"]]


def clean_dataset(df):
    """Clean the dataset."""
    print(f"\n   Cleaning dataset...")
    original_count = len(df)

    # Remove empty texts
    df = df.dropna(subset=["text"])
    df = df[df["text"].str.strip() != ""]

    # Remove duplicates
    df = df.drop_duplicates(subset=["text"])

    # Ensure valid labels
    valid_labels = ["safe", "low", "medium", "high"]
    df = df[df["risk_level"].isin(valid_labels)]

    print(f"   Removed {original_count - len(df):,} invalid/duplicate samples")

    return df


def main():
    """Main function to create clean dataset."""

    # Get project root
    project_root = get_project_root()
    os.chdir(project_root)

    print("=" * 60)
    print("WiQaya - Create Clean Dataset")
    print("=" * 60)

    # Collect all datasets
    all_dfs = []

    # 1. Load L-HSAB dataset (Hate Speech) - harmful only, no "normal"
    print("\n[1/5] L-HSAB Dataset (Hate Speech - harmful only)")
    lhsab_path = "data/raw/L-HSAB_train.csv"
    if os.path.exists(lhsab_path):
        lhsab_df = load_lhsab_dataset(lhsab_path, CONFIG["lhsab_mapping"])
        all_dfs.append(lhsab_df)

    # 2. Load Let-Mi dataset (Misogyny) - harmful only, no "none"
    print("\n[2/5] Let-Mi Dataset (Misogyny - harmful only)")
    letmi_path = "data/raw/let-mi_train_part.csv"
    if os.path.exists(letmi_path):
        letmi_df = load_letmi_dataset(letmi_path, CONFIG["letmi_mapping"])
        all_dfs.append(letmi_df)

    # 3. Load harmful samples
    print("\n[3/5] Harmful Samples")
    harmful_df = load_harmful_samples("data/raw")
    if len(harmful_df) > 0:
        all_dfs.append(harmful_df)

    # 4. Add custom samples
    print("\n[4/5] Custom Samples")
    custom_df = add_custom_samples(CONFIG["custom_samples"])
    if len(custom_df) > 0:
        all_dfs.append(custom_df)

    # 5. Load genuinely safe Arabic tweets (replacing old L-HSAB/Let-Mi safe samples)
    print("\n[5/5] Safe Arabic Tweets (from sentiment datasets)")
    safe_path = "data/raw/safe_tweets.csv"
    safe_df = load_safe_tweets(safe_path, CONFIG["safe_tweet_count"], CONFIG["random_seed"])
    if len(safe_df) > 0:
        all_dfs.append(safe_df)

    # Combine all
    print("\n" + "-" * 60)
    print("Combining all datasets...")
    combined_df = pd.concat(all_dfs, ignore_index=True)
    print(f"Total before cleaning: {len(combined_df):,}")

    # Clean
    combined_df = clean_dataset(combined_df)

    # Shuffle
    combined_df = shuffle(combined_df, random_state=CONFIG["random_seed"])

    # Final distribution
    print("\n" + "=" * 60)
    print("FINAL DATASET")
    print("=" * 60)
    print(f"\nTotal samples: {len(combined_df):,}")
    print(f"\nDistribution:")
    for level in ["safe", "low", "medium", "high"]:
        count = len(combined_df[combined_df["risk_level"] == level])
        percentage = (count / len(combined_df)) * 100
        print(f"  - {level}: {count:,} ({percentage:.1f}%)")

    # Save
    combined_df.to_csv(CONFIG["output_path"], index=False)
    print(f"\nSaved to: {CONFIG['output_path']}")

    print("\n" + "=" * 60)
    print("Done!")
    print("=" * 60)


# ==============================================
# MAIN
# ==============================================

if __name__ == "__main__":
    main()
