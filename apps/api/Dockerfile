FROM python:3.11-slim

WORKDIR /app

# Only install libpq5 for runtime (psycopg2-binary includes its own libpq)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

RUN useradd --system --uid 10001 --create-home charagent
USER charagent
CMD ["uvicorn","main:app","--host","0.0.0.0","--port","8000","--no-access-log"]
