# WiQaya - وقاية

AI-powered monitoring system for detecting harmful Arabic content on X (Twitter).

## Overview

WiQaya analyzes Arabic text and images from X (Twitter) to detect harmful content and classify it into risk levels:
- **Safe**: Normal, benign content
- **Low**: Mildly offensive, minor insults
- **Medium**: Clearly harmful or aggressive
- **High**: Severe harm, threats, requires immediate attention

## Project Structure

```
WiQaya/
├── venv/              (shared virtual environment)
├── requirements.txt   (shared dependencies)
├── text-harmful/      (Phase 1 - DONE)
└── image/             (Phase 2 - NEXT)
```

## Current Status

### Phase 1: Text Harmful Content Detection - DONE
- Fine-tuned MARBERT (UBC-NLP/MARBERT) on ~11.3K Arabic samples
- 4-class classification: safe, low, medium, high
- Same-domain safe data from L-HSAB ("normal") and Let-Mi ("none") for better accuracy
- Datasets: L-HSAB (hate speech), Let-Mi (misogyny), custom harmful samples
- Training outputs per-class F1 scores and confusion matrix

### Phase 2: Image Harmful Content Detection - NEXT
- Detect inappropriate/violent/explicit images
- Needs image dataset and different architecture

### Phase 3: Full System Integration - PLANNED
- All models detect harmful content from X (Twitter) tweets
- Results stored in a cloud database (PostgreSQL)
- React dashboard to display detection results
- n8n automation to orchestrate the full pipeline
- FastAPI backend to serve the models
- Docker for containerization

## Tech Stack

### Current (ML Models)
- **Language**: Python 3.12.10
- **ML Framework**: PyTorch (CUDA 12.1)
- **NLP**: HuggingFace Transformers
- **Base Model**: MARBERT (pre-trained on 1B Arabic tweets)
- **GPU**: NVIDIA RTX 3070 (8GB VRAM)

### Planned (Full System)
- **Backend**: Python + FastAPI
- **Frontend**: React
- **Database**: PostgreSQL
- **Automation**: n8n
- **Containerization**: Docker

## Quick Start

### Prerequisites
- Python 3.12+
- NVIDIA GPU with CUDA support
- Git

### Setup
```bash
cd WiQaya
python -m venv venv
source venv/Scripts/activate  # Windows
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
pip install -r requirements.txt
```

### Run Prediction (Text Harmful Model)
```bash
cd text-harmful
source ../venv/Scripts/activate
PYTHONIOENCODING=utf-8 python src/evaluation/predict.py
```

### Train Model
```bash
cd text-harmful
source ../venv/Scripts/activate
python src/preprocessing/create_clean_dataset.py
python src/training/train.py
```

### Dataset Format (CSV)
```csv
text,risk_level
"النص العربي",safe
"نص مسيء",low
"نص ضار",medium
"نص ضار جدا",high
```

## License

This project is part of a graduation project at King Abdulaziz University.
