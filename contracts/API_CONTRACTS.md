# API Contracts

Base URL: `http://localhost:8000/api`

## 1. Goals

### `POST /goals`
Request:

```json
{
  "prompt": "Design UI for gym website"
}
```

Response:

```json
{
  "id": "uuid",
  "prompt": "Design UI for gym website",
  "status": "planned",
  "planner": {
    "plan": [
      {
        "step_index": 0,
        "description": "Analyze the goal and collect relevant context.",
        "tool_hint": "web_search",
        "expected_output": "Context summary"
      }
    ],
    "required_tools": ["figma", "web_search"],
    "recommended_model": "gemini-2.5-pro",
    "risk_level": "low"
  },
  "created_at": "2026-03-10T13:04:00Z",
  "updated_at": "2026-03-10T13:04:00Z"
}
```

### `GET /goals/{goal_id}`
Returns a goal and planner payload.

### `POST /goals/{goal_id}/plan`
Regenerates planner output from existing prompt.

## 2. Runs

### `POST /runs`
Request:

```json
{
  "goal_id": "uuid",
  "model_override": "gemini-2.5-pro"
}
```

Response:

```json
{
  "id": "uuid",
  "goal_id": "uuid",
  "status": "running",
  "model_used": "gemini-2.5-pro",
  "current_step_index": 0,
  "started_at": "2026-03-10T13:05:00Z",
  "ended_at": null,
  "created_at": "2026-03-10T13:05:00Z",
  "steps": [
    {
      "id": "uuid",
      "run_id": "uuid",
      "step_index": 0,
      "description": "Analyze the goal and collect relevant context.",
      "tool_used": "web_search",
      "status": "completed",
      "logs": "Step 1 completed",
      "created_at": "2026-03-10T13:05:00Z",
      "updated_at": "2026-03-10T13:05:02Z"
    }
  ]
}
```

### `GET /runs?status=running`
Returns filtered runs.

### `GET /runs/{run_id}`
Returns single run.

### `POST /runs/{run_id}/cancel`
Cancels in-progress run.

### `POST /runs/{run_id}/retry`
Request:

```json
{
  "from_step_index": 2
}
```

Retries from the given step. If omitted, retries from first failed step.

## 3. MCP Connections

### `GET /mcp/connections`
List all MCP connections.

### `POST /mcp/connections`
Request:

```json
{
  "name": "Figma",
  "base_url": "https://api.figma.com",
  "auth_type": "oauth2",
  "auth_data": {
    "token": "secret"
  },
  "scopes": ["file.read", "file.write"]
}
```

### `PATCH /mcp/connections/{connection_id}`
Partial update for URL/auth/scopes/status.

### `DELETE /mcp/connections/{connection_id}`
Deletes connection.

## 4. Models

### `GET /models`
List configured models.

### `POST /models`
Request:

```json
{
  "provider": "gemini",
  "model_name": "gemini-2.5-pro",
  "api_key": "key",
  "is_default": true
}
```

### `PATCH /models/{model_id}`
Update model name/key/default/status.

### `DELETE /models/{model_id}`
Delete model config.

### `POST /models/test`
Tests provider connectivity before saving:

```json
{
  "provider": "gemini",
  "model_name": "gemini-2.5-pro",
  "api_key": "key"
}
```

## 5. Schedules

### `GET /schedules`
List schedules.

### `POST /schedules`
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

## 6. Files + Google Drive

### `POST /files/upload`
Multipart upload for local storage.

### `GET /files`
List uploaded files.

### `POST /files/{file_id}/google-drive`
Uploads stored file to connected Google Drive.

### `GET /integrations/google-drive/connect-url`
Returns OAuth connect URL.

### `GET /integrations/google-drive/callback`
OAuth callback to store tokens.

### `GET /integrations/google-drive/status`
Returns Google Drive connection status.

## 7. Health

### `GET /health`
Service status check with environment and timestamp.
