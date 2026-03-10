# Implementation Backlog (Planner-First MVP)

## Epic 1: Planning Experience

1. Prompt-first Action Chat
   - centered entry state
   - loading/error handling
2. Gemini planner integration
   - strict JSON parsing + validation
   - fallback planner on API failure
3. Plan editor
   - add/delete/update steps
   - save plan updates to backend

## Epic 2: Model Management

1. Add/test model API keys
2. Set default model
3. Show configured model list and status

## Epic 3: Execution Engine

1. Create run and step rows from plan
2. Execute each step with selected Gemini model
3. Persist step logs and run status transitions
4. Cancel and retry run APIs

## Epic 4: Runs Dashboard

1. Real run list with status filters
2. Run detail panel with step logs
3. Cancel/retry controls
4. Auto-refresh active runs

## Epic 5: Scheduler

1. Create schedule from goal + cron + timezone
2. List schedules and next run time
3. Enable/disable and delete schedule

## Cross-Cutting

1. Postgres reliability and clear startup errors
2. Strong schema typing between frontend and backend
3. Build/compile verification in CI
