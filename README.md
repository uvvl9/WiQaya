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
└── image/             (Phase 2 - DONE)
    └── src/evaluation/predict.py
```

## Current Status

### Phase 1: Text Harmful Content Detection - DONE
- Fine-tuned MARBERT (UBC-NLP/MARBERT) on ~11.3K Arabic samples
- 4-class severity classification: safe, low, medium, high
- Same-domain safe data from L-HSAB ("normal") and Let-Mi ("none") for better accuracy
- Datasets: L-HSAB (hate speech), Let-Mi (misogyny), custom harmful samples
- Training outputs per-class F1 scores and confusion matrix

### Phase 2: Image Harmful Content Detection - DONE
- API-based approach using OpenRouter (Qwen3 VL 30B Thinking)
- No dataset or training needed — vision model analyzes any image via URL
- 4-class severity classification: safe, low, medium, high
- Multi-label type classification: Violence, Harassment, Hate, Sexual, Selfharm
- Interactive prediction script: enter image URL → get result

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
- **Text Base Model**: MARBERT (pre-trained on 1B Arabic tweets)
- **Image Model**: Qwen3 VL 30B Thinking via OpenRouter API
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

### Run Text Model
```bash
cd text-harmful
source ../venv/Scripts/activate
PYTHONIOENCODING=utf-8 python src/evaluation/predict.py
```

### Train Text Model
```bash
cd text-harmful
source ../venv/Scripts/activate
python src/preprocessing/create_clean_dataset.py
python src/training/train.py
```

### Run Image Model
> **Before running**, make sure you've completed the Setup step above (`pip install -r requirements.txt`) so `openai` and `python-dotenv` are installed.
>
> Also add your OpenRouter API key to `image/.env`:
> ```
> OPENROUTER_API_KEY=your-key-here
> ```

```bash
cd image
source ../venv/Scripts/activate
python src/evaluation/predict.py
```

## License

This project is part of a graduation project at King Abdulaziz University.
