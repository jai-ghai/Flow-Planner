# Product Design Blueprint

## 1. Product Direction

### Goal
Turn a plain-language action request into a reliable, trackable execution run.

### Product Principles
1. Plan first, execute second.
2. Ask for missing dependencies before running.
3. Show progress at step granularity.
4. Keep users in control with explicit approvals and cancel options.
5. Make failures diagnosable through logs and run states.

## 2. Primary Users

1. Builder: wants fast automation with low setup overhead.
2. Operator: needs predictable runs, logs, and retry/cancel controls.
3. Team Lead: wants governance, safety rules, and schedule reliability.

## 3. Information Architecture

1. Action Chat
2. MCP Marketplace
3. Model Management
4. Runs Dashboard
5. Scheduler
6. Settings

Navigation model: top-level left sidebar, contextual right panel for run details and alerts.

## 4. Page Designs

## 4.1 Action Chat (Core)

### Purpose
Capture intent, generate plan, confirm dependencies, and launch execution.

### Layout
1. Prompt composer (top)
2. Plan preview with editable steps (left center)
3. Tool/model recommendation panel (right center)
4. Dependency checklist + connect actions (right)
5. Execution timeline with live logs (bottom)

### Key Actions
1. `Generate Plan`
2. `Approve & Execute`
3. `Edit Steps`
4. `Cancel Run`
5. `Retry Failed Step`

## 4.2 MCP Marketplace

### Sections
1. Connected MCPs
2. Available MCP Catalog
3. Add Custom MCP

### Required States
1. connected
2. disconnected
3. auth_failed
4. rate_limited

## 4.3 Model Management

### Core Controls
1. Add provider key
2. Set default model by task type
3. Fallback model order
4. Connectivity test

## 4.4 Runs Dashboard

### Views
1. Running
2. Completed
3. Failed
4. Cancelled

### Row Fields
1. Run id
2. Goal summary
3. Status
4. Duration
5. Last updated
6. Failure reason (if any)

## 4.5 Scheduler

### Controls
1. Cron expression with human-readable preview
2. Timezone selector
3. Enable/disable switch
4. Last run result

## 5. UX Behavior

## 5.1 Approval Gate

- If required MCPs are missing, execution button is disabled.
- CTA changes to `Connect Required Tools`.
- Once satisfied, CTA changes to `Approve & Execute`.

## 5.2 Failure Handling

- Step failure surfaces:
  - concise reason
  - full logs
  - retry option
  - skip with warning (optional policy)

## 5.3 Cancellation

- Soft cancel: finishes in-flight request, stops future steps.
- UI shows `cancelling` interim state until worker confirms.

## 6. Design System (Initial)

## 6.1 Visual Direction

Confident editorial interface with warm neutrals, orange action accents, and teal operational signals.

## 6.2 Tokens

- Colors
  - Background: `#f7f3ea`
  - Surface: `#fffdf8`
  - Ink: `#0f172a`
  - Accent: `#f97316`
  - Secondary: `#0f766e`
  - Success: `#15803d`
  - Warning: `#b45309`
  - Danger: `#b91c1c`
- Radius
  - small `10px`, medium `16px`, large `24px`
- Spacing scale
  - `4, 8, 12, 16, 24, 32`
- Typography
  - Headings: `Space Grotesk`
  - Body: `Plus Jakarta Sans`
  - Mono/logs: `JetBrains Mono`

## 6.3 Component Set (MVP)

1. PromptComposer
2. PlanCard
3. ToolBadge
4. DependencyItem
5. RunTimeline
6. StepLogPanel
7. StatusPill
8. CronBuilder

## 7. Trust, Safety, and Governance

1. Per-workspace execution guardrails.
2. High-risk action confirmation rule.
3. File upload limits by type and size.
4. Secrets never shown in logs.
5. Full audit history for execution changes.

## 8. MVP Design Exit Criteria

1. User can go from prompt to completed run without hidden setup steps.
2. Missing dependencies are surfaced before execution.
3. Failed steps can be diagnosed and retried.
4. Runs and schedules are understandable in under 30 seconds.
