FROM python:3.12-slim

WORKDIR /app

RUN pip install --no-cache-dir flask flask-cors openai python-dotenv

COPY api_image.py .

EXPOSE 5001

CMD ["python", "api_image.py"]
