# UX Flows

## 1. Prompt to Plan Flow

1. User submits prompt in Action Chat.
2. System calls planner model.
3. Planner returns:
   - structured steps
   - required MCP tools
   - recommended model
   - risk level
4. UI renders plan draft and dependency panel.
5. User can edit step text or remove/add steps.
6. User confirms plan.

Success criteria:
1. Planner JSON validates schema.
2. Required tools list is visible and actionable.
3. Risk level appears before execution.

## 2. Dependency Resolution Flow

1. System checks each required MCP against connected list.
2. Missing tool shows `Not Connected`.
3. User opens marketplace and connects tool.
4. System re-validates connection.
5. Execution CTA unlocks when all required dependencies are healthy.

Edge cases:
1. OAuth denied.
2. API key invalid.
3. Connection passes but scope is insufficient.

## 3. Execution Flow

1. User clicks `Approve & Execute`.
2. Run is created with status `ready`, then `running`.
3. Worker queues each step in order.
4. Each step transitions:
   - `queued`
   - `running`
   - `completed` or `failed`
5. Logs stream into timeline.
6. Run completes with:
   - `completed`
   - `failed`
   - `cancelled`

Expected UI behavior:
1. Current step is highlighted.
2. Completed steps are collapsible.
3. Failed step exposes reason and retry action.

## 4. Retry Flow

1. User selects failed step.
2. User chooses:
   - Retry step only
   - Retry from failed step onward
3. System creates retry context with inherited inputs.
4. Timeline shows retry chain with timestamps.

Policy recommendation:
1. Maximum 3 retries per step by default.
2. Exponential backoff for transient failures.

## 5. Schedule Flow

1. User opens Scheduler tab.
2. User selects goal + cron + timezone.
3. System validates cron format.
4. User enables schedule.
5. Runs execute automatically on schedule.
6. Dashboard surfaces last run outcome.

Failure handling:
1. Missed trigger creates warning event.
2. Consecutive failures auto-disable after threshold (configurable).

## 6. Settings and Governance Flow

1. User sets model defaults by workflow type.
2. User configures execution safety level.
3. User sets file limits and allowed MIME types.
4. User saves workspace policy.

Validation rules:
1. Dangerous actions require explicit confirmation.
2. If no valid model key exists, execution start is blocked.
