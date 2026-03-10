# Action Flow AI

Execution-first AI orchestration platform scaffold.

## Repository Structure

- `apps/web`: Next.js 15 frontend scaffold (dashboard pages + typed API client)
- `apps/api`: FastAPI backend scaffold (routes, schemas, SQLAlchemy models, services, worker stubs)
- `contracts`: OpenAPI and request/response contract docs
- `docs`: product and UX documentation
- `prototype`: static clickable concept used for initial design direction

## Frontend (`apps/web`)

### Included

- App Router dashboard for:
  - Action Chat
  - MCP Marketplace
  - Model Management
  - Runs Dashboard
  - Scheduler
  - Settings
- Shared components:
  - sidebar
  - headers
  - status pills
  - interactive Action Chat workspace
- Typed API client and shared domain types.

### Run

```bash
cd apps/web
npm install
npm run dev
```

## Backend (`apps/api`)

### Included

- FastAPI routes:
  - `/api/health`
  - `/api/goals`
  - `/api/runs`
  - `/api/mcp/connections`
  - `/api/models`
  - `/api/schedules`
  - `/api/files`
  - `/api/integrations/google-drive`
- SQLAlchemy models:
  - goals
  - execution_runs
  - execution_steps
  - mcp_connections
  - models
  - schedules
- Planner service stub (Gemini integration point)
- Execution lifecycle service (create/run/cancel/retry)
- Scheduler service (cron validation + next run calculation)
- Celery worker task stubs for async execution mode.

### Run

```bash
cd apps/api
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

Required for real planning:

```env
GEMINI_API_KEY=your_key
GEMINI_PLANNER_MODEL=gemini-2.5-pro
GEMINI_EXECUTION_MODEL=gemini-2.5-pro
```

Optional Google Drive integration:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:8000/api/integrations/google-drive/callback
```

## API Contracts

- Human-readable contract: `contracts/API_CONTRACTS.md`
- OpenAPI spec: `contracts/openapi.yaml`

## Optional Local Infra

Use Docker compose for Postgres + Redis:

```bash
docker compose up -d
```

Then update `apps/api/.env`:

```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/agent_flow_manager
REDIS_URL=redis://localhost:6379/0
EXECUTION_MODE=celery
```

If you still get `password authentication failed for user "postgres"`:

```bash
docker compose down -v
docker compose up -d
```

If you are using a locally installed Postgres (not Docker), set the real password in `DATABASE_URL`
or run:

```sql
ALTER USER postgres WITH PASSWORD 'postgres';
CREATE DATABASE agent_flow_manager;
```
