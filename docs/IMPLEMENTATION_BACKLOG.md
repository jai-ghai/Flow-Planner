# Implementation Backlog (MVP)

## Epic 1: Planning Experience

1. Build Action Chat shell
   - Acceptance:
     - prompt input accepts multi-line text
     - submit triggers planner API
     - loading and error states are visible
2. Planner schema validation
   - Acceptance:
     - rejects malformed responses
     - maps errors into user-readable messages
3. Plan editor
   - Acceptance:
     - add, delete, and reorder steps
     - save edited plan before execution

## Epic 2: MCP Connectivity

1. MCP connection model + CRUD
   - Acceptance:
     - add/edit/delete connection
     - encrypted secret storage
2. Connection health checks
   - Acceptance:
     - status badges update live
     - failed auth shows actionable message
3. Marketplace UI
   - Acceptance:
     - connected and available tabs
     - custom MCP form with validation

## Epic 3: Model Management

1. Provider key management
   - Acceptance:
     - add Gemini key
     - mask and rotate key
2. Model policy config
   - Acceptance:
     - set default
     - set fallback order
3. Connectivity test endpoint
   - Acceptance:
     - success/failure reflected in UI

## Epic 4: Execution Engine

1. Run creation and lifecycle
   - Acceptance:
     - states: draft/ready/running/waiting/completed/failed/cancelled
2. Step worker execution
   - Acceptance:
     - sequential execution with retries
     - step logs persisted
3. Cancel and retry APIs
   - Acceptance:
     - cancel prevents next step start
     - retry from failed step works

## Epic 5: Runs Dashboard

1. Runs list with filters
   - Acceptance:
     - filter by status
     - search by goal text
2. Run detail pane
   - Acceptance:
     - timeline, logs, and duration
3. Failure diagnostics
   - Acceptance:
     - structured reason code
     - raw log access

## Epic 6: Scheduler

1. Create/disable schedules
   - Acceptance:
     - cron + timezone required
     - next run preview displayed
2. Scheduler worker
   - Acceptance:
     - triggers run at expected time
     - records missed runs
3. Safety controls
   - Acceptance:
     - auto-disable after repeated failures
     - alert event emitted

## Cross-Cutting

1. Observability
   - structured logs, trace ids, error taxonomy
2. Security
   - encrypted secrets, RBAC-ready schema, audit trails
3. QA
   - contract tests for planner JSON
   - integration tests for run lifecycle
