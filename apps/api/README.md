# Action Flow API

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Set `GEMINI_API_KEY` in `.env` before generating plans.
Set `EXECUTION_MODE=queue` to run queued execution without Celery for local dev.
If external model calls fail or timeout, keep `PLANNER_FALLBACK_ON_ERROR=true` to auto-generate a local fallback plan.

## Start API

```bash
uvicorn app.main:app --reload --port 8000
```

## Start Celery Worker (optional)

```bash
celery -A app.workers.celery_app.celery_app worker --loglevel=info
```

Set `EXECUTION_MODE=celery` in `.env` to run async task execution.

## Postgres Troubleshooting

If startup fails with `password authentication failed for user "postgres"`:

1. Using Docker compose:

```bash
docker compose down -v
docker compose up -d
```

2. Using local Postgres:
   - Ensure your `DATABASE_URL` has the actual password.
   - Ensure DB exists:

```sql
ALTER USER postgres WITH PASSWORD 'postgres';
CREATE DATABASE agent_flow_manager;
```
