# Product Design Blueprint

## 1. Product Direction

### Goal
Turn a plain-language action request into a reliable, editable plan and trackable execution run.

### Product Principles
1. Plan first, execute second.
2. Keep the first screen simple and prompt-first.
3. Allow plan edits before execution.
4. Show step-level status and logs during execution.
5. Keep run history and schedules easy to manage.

## 2. Information Architecture

1. Action Chat
2. Planners
3. Model Management
4. Runs Dashboard
5. Scheduler
6. Settings

## 3. Page Designs

## 3.1 Action Chat (Core)

### Purpose
Capture prompt, generate plan via Gemini, edit steps, pick model, execute.

### Layout
1. Empty state: centered prompt input (search-like).
2. Planned state: editable steps panel + execution panel.
3. Execution output: live step logs and run status.

### Key Actions
1. `Generate`
2. `Save Plan`
3. `Regenerate Plan`
4. `Execute Plan`

## 3.2 Planners

### Purpose
Show all saved planners and continue work on any planner.

### Key Data
1. Planner id
2. Prompt
3. Status
4. Step count
5. Recommended model

## 3.3 Model Management

### Purpose
Manage model keys and default model behavior.

### Core Controls
1. Add provider key
2. Set default model
3. Test provider/model key

## 3.4 Runs Dashboard

### Purpose
Track execution progress and handle retries/cancellation.

### Views
1. Filter by status
2. Select a run
3. Inspect step logs
4. Cancel or retry run

## 3.5 Scheduler

### Purpose
Create recurring plan executions by cron schedule.

### Controls
1. Select planner goal
2. Cron expression
3. Timezone
4. Enable/disable
5. Delete schedule

## 4. Design System

### Visual Direction
Warm neutral surfaces with orange action accents and teal secondary controls.

### Tokens
1. Background: `#f7f3ea`
2. Surface: `#fffdf8`
3. Ink: `#0f172a`
4. Accent: `#f97316`
5. Secondary: `#0f766e`

## 5. MVP Exit Criteria

1. User can go from prompt to generated plan with Gemini.
2. User can edit plan steps and save.
3. User can execute and monitor run/step status.
4. User can retry/cancel runs.
5. User can create and manage recurring schedules.
