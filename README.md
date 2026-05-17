# WiQaya - وقاية

AI-powered system for detecting harmful Arabic content on X (Twitter).

---

## Overview

WiQaya monitors Arabic posts on X (Twitter) and analyzes them for harmful content. Each post is classified by **severity** and **content type**.

| Severity | Description |
|----------|-------------|
| Safe | Normal, benign content |
| Low | Mildly offensive or minor insults |
| Medium | Clearly harmful or aggressive |
| High | Severe threats, requires immediate attention |

| Type | Description |
|------|-------------|
| Violence | Threats, physical harm, weapons |
| Harassment | Insults, dehumanization |
| Hate | Racial, religious, or gender-based hate |
| Sexual | Explicit or sexual content |
| Selfharm | Suicide or self-injury references |

A post can have multiple types (e.g. Violence + Harassment).

---

## Architecture

### Text Detection — Two-Model Pipeline

Instead of a single model with rule-based type detection, WiQaya uses two separate fine-tuned MARBERT models:

```
Input text
    │
    ▼
┌─────────────┐
│ Level Model │  →  safe / low / medium / high
└─────────────┘
    │
    │ (if not safe)
    ▼
┌────────────┐
│ Type Model │  →  Violence / Harassment / Hate / Sexual / Selfharm
└────────────┘
    │
    ▼
Result: { level, types }
```

- **Level model** is trained on ~11,643 Arabic sentences with severity labels
- **Type model** is trained on ~1,019 Arabic keywords with type labels
- All types with confidence above **20%** are included in the result
- Safe fallback: if model confidence is too low, the text is classified as safe

### Image Detection

Uses OpenRouter (Qwen3 VL 30B Thinking) — a vision model that analyzes images directly via URL. No training required.

---

## Project Structure

```
WiQaya/
├── venv/                          (shared virtual environment)
├── requirements.txt
├── Text/                          (Text detection)
│   ├── data/
│   │   ├── level_dataset.csv      (~11,643 rows — text, risk_level)
│   │   └── type_dataset.csv       (1,019 rows — text, type)
│   ├── src/
│   │   ├── training/
│   │   │   ├── train_level.py     (trains the level model)
│   │   │   └── train_type.py      (trains the type model)
│   │   └── evaluation/
│   │       ├── pipeline_predict.py       (interactive pipeline tester)
│   │       └── test_pipeline_predict.py  (unit tests)
│   ├── models/
│   │   ├── level-model/final/     (saved after training)
│   │   └── type-model/final/      (saved after training)
│   └── api_text.py                (FastAPI server)
└── Image/                         (Image detection)
    ├── src/evaluation/
    │   ├── predict.py             (interactive image tester)
    │   └── test_predict.py        (unit tests)
    └── api_image.py               (image API)
```

---

## Setup

**Requirements:** Python 3.12+, NVIDIA GPU with CUDA

```bash
cd WiQaya
python -m venv venv
source venv/Scripts/activate
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
pip install -r requirements.txt
```

---

## Text Model

### Train

Train the level model first, then the type model. Both must be trained before running the pipeline.

```bash
cd Text
source ../venv/Scripts/activate

# Step 1 — train level model (~30-45 min on RTX 3060)
python src/training/train_level.py

# Step 2 — train type model (~5 min)
python src/training/train_type.py
```

Models are saved to `Text/models/level-model/final/` and `Text/models/type-model/final/`.

### Test Interactively

After both models are trained, run the pipeline interactively in the terminal:

```bash
PYTHONIOENCODING=utf-8 python src/evaluation/pipeline_predict.py
```

Type any Arabic text and the pipeline will return the severity level, content types, and confidence scores for each class.

Example:
```
>>> يا كلب راح اقتلك

  Level : HIGH
  Type  : Violence, Harassment

  Level probabilities:
      safe: ████                 18.2%
       low: ██                    9.1%
    medium: ████                 17.4%
      high: ██████████████       55.3%

  Type probabilities:
     Violence: ████████████████  68.4%
   Harassment: ██████            24.1%
         Hate: █                  4.3%
       Sexual: ░                  1.9%
     Selfharm: ░                  1.3%
```

### Run API

```bash
python api_text.py
```

API runs at `http://localhost:8000`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/analyze` | POST | Analyze a single text |
| `/batch` | POST | Analyze up to 100 texts |

**Example request:**
```json
POST /analyze
{ "text": "يا كلب راح اقتلك" }
```

**Example response:**
```json
{
  "level": "high",
  "types": ["Violence", "Harassment"],
  "level_probs": { "safe": 0.182, "low": 0.091, "medium": 0.174, "high": 0.553 },
  "type_probs": { "Violence": 0.684, "Harassment": 0.241, "Hate": 0.043, "Sexual": 0.019, "Selfharm": 0.013 }
}
```

---

## Image Model

```bash
cd image
source ../venv/Scripts/activate
python src/evaluation/predict.py
```

> Requires `OPENROUTER_API_KEY` in `image/.env`

---

## Unit Testing

Unit tests verify the core prediction logic for both pipelines without making real API calls or loading real models.

```bash
# Image tests
pytest Image/src/evaluation/test_predict.py -v

# Text tests
pytest Text/src/evaluation/test_pipeline_predict.py -v
```

| Test File | Tests |
|-----------|-------|
| `test_predict.py` | Safe clears types, harmful returns types, think tags stripped, invalid JSON defaults to safe, unknown label sanitized |
| `test_pipeline_predict.py` | Safe prediction, high confidence harmful, low confidence overrides to safe, pipeline skips type model for safe, pipeline runs type model for harmful |

---

## Run with Docker

Two things must exist on the machine before `docker compose up`:

1. The trained models, copied into:
   ```
   Text/models/level-model/final/
   Text/models/type-model/final/
   ```
2. `image/.env` containing:
   ```
   OPENROUTER_API_KEY=sk-or-...
   ```

Then start both APIs:

```powershell
docker compose up -d --build
```

`text-api` runs on `http://localhost:8000` (needs an NVIDIA GPU + NVIDIA Container Toolkit) and `image-api` runs on `http://localhost:5001`. Hit `/health` on either to confirm.

---

## Full System Integration (Planned)

- **n8n** fetches tweets from X API → sends to text and image APIs → saves to Supabase
- **Supabase** stores all results (tweet_id, text, level, types, created_at)
- **React dashboard** displays and filters results
- **Docker** containerizes all services

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Text ML | MARBERT (UBC-NLP/MARBERT) fine-tuned on Arabic tweets |
| Image ML | Qwen3 VL 30B Thinking via OpenRouter |
| ML Framework | PyTorch + HuggingFace Transformers |
| API | FastAPI + Uvicorn |
| Database | Supabase (PostgreSQL) |
| Automation | n8n |
| Frontend | React |
| GPU | NVIDIA RTX 3060, CUDA 12.1 |

---

## License

This project is part of a graduation project at King Abdulaziz University.
