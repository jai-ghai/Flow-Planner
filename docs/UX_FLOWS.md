# UX Flows

## 1. Prompt to Plan

1. User enters prompt in Action Chat.
2. Backend calls Gemini planner.
3. Planner returns structured JSON:
   - plan steps
   - required task tags
   - recommended model
   - risk level
4. UI shows editable plan.
5. User edits/adds/removes steps and saves.

## 2. Plan to Execution

1. User selects model.
2. User clicks `Execute Plan`.
3. System creates run (`ready` -> `running`).
4. Steps execute sequentially.
5. Each step status updates:
   - `queued`
   - `running`
   - `completed` or `failed`
6. Run ends in:
   - `completed`
   - `failed`
   - `cancelled`

## 3. Runs Management

1. User opens Runs Dashboard.
2. Filters by status.
3. Selects run to inspect logs.
4. User can cancel active run or retry a completed/failed/cancelled run.

## 4. Planner Continuation

1. User opens Planners page.
2. Selects existing planner.
3. Continues from Action Chat with preloaded plan.
4. Re-saves or executes updated plan.

## 5. Scheduling

1. User opens Scheduler.
2. Selects goal + cron + timezone.
3. Creates schedule.
4. Enables/disables or deletes schedule later.
