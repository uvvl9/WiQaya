FROM python:3.12-slim

WORKDIR /app

RUN pip install --no-cache-dir \
    torch torchvision torchaudio \
    --index-url https://download.pytorch.org/whl/cu121

RUN pip install --no-cache-dir \
    "transformers<5.0.0" \
    "tokenizers<0.20" \
    "accelerate==0.34.2" \
    "safetensors==0.4.5" \
    fastapi \
    uvicorn \
    python-dotenv

COPY api_text.py .

EXPOSE 8000

CMD ["python", "api_text.py"]
