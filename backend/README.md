# AWS Route 53 Clone — FastAPI Backend

FastAPI + SQLAlchemy + Alembic + SQLite backend simulating Amazon Route 53 Hosted Zones and DNS Record management.

## Setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python scripts/seed.py
uvicorn app.main:app --reload --port 8000
```

## API Docs & Health

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/api/health`

## Running Tests

```bash
pytest -v
```
