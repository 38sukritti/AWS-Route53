#!/usr/bin/env bash
set -euo pipefail

echo "Running Alembic database migrations..."
alembic upgrade head

echo "Running idempotent seed script..."
python scripts/seed.py

echo "Starting FastAPI server..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
