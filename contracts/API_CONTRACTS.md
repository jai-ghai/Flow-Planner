# API Contracts (Planner-Only Scope)

Base URL: `http://localhost:8000/api`

## 1. Health

### `GET /health`
Returns service health state.

## 2. Goals (Planner)

### `POST /goals`
Creates a goal and generates a plan using Gemini.

Request:
```json
{
  "prompt": "Build a gym landing page design system and implementation checklist."
}
```

Response:
```json
{
  "id": "uuid",
  "prompt": "string",
  "status": "planned",
  "planner": {
    "plan": [
      {
        "step_index": 0,
        "description": "string",
        "tool_hint": "string|null",
        "expected_output": "string|null"
      }
    ],
    "required_tools": ["string"],
    "recommended_model": "gemini-2.5-pro",
    "risk_level": "low|medium|high"
  },
  "created_at": "iso_datetime",
  "updated_at": "iso_datetime"
}
```

### `GET /goals`
Lists all goals.

### `GET /goals/{goal_id}`
Returns one goal.

### `POST /goals/{goal_id}/plan`
Regenerates plan for an existing goal prompt.

### `PUT /goals/{goal_id}/plan`
Updates plan steps and planner metadata.

## 3. Runs (Execution)

### `POST /runs`
Creates a run from a goal and starts execution.

Request:
```json
{
  "goal_id": "uuid",
  "model_override": "gemini-2.5-pro"
}
```

### `GET /runs`
Lists execution runs. Optional query: `?status=running`.

### `GET /runs/{run_id}`
Returns full run details including steps and logs.

### `POST /runs/{run_id}/cancel`
Cancels an active run.

### `POST /runs/{run_id}/retry`
Retries run from failed step or an explicit index.

Request:
```json
{
  "from_step_index": 2
}
```

## 4. Models

### `GET /models`
List configured models.

### `POST /models`
Create model config.

### `PATCH /models/{model_id}`
Update model config (default/model/status/key).

### `DELETE /models/{model_id}`
Delete model config.

### `POST /models/test`
Test a provider/model/api_key combination.

### `POST /models/{model_id}/test`
Test an existing saved model.

## 5. Schedules

### `GET /schedules`
List schedules.

### `POST /schedules`
Create schedule.

Request:
```json
{
  "goal_id": "uuid",
  "cron_expression": "0 9 * * MON-FRI",
  "timezone": "Asia/Kolkata"
}
```

### `PATCH /schedules/{schedule_id}`
Update cron/timezone/status.

### `DELETE /schedules/{schedule_id}`
Delete schedule.
