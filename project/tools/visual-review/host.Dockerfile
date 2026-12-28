FROM python:3.11-slim
RUN pip install --no-cache-dir pillow==11.0.0
WORKDIR /repo
COPY . .
CMD ["python", "tools/visual-review/sync.py", "--host", "--watch"]
