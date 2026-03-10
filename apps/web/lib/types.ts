export type GoalStatus =
  | "draft"
  | "planned"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type RunStatus =
  | "draft"
  | "ready"
  | "running"
  | "waiting"
  | "completed"
  | "failed"
  | "cancelled";

export type StepStatus = "queued" | "running" | "retrying" | "completed" | "failed";

export type ScheduleStatus = "enabled" | "disabled";

export type PlannerStep = {
  step_index: number;
  description: string;
  tool_hint?: string | null;
  expected_output?: string | null;
};

export type PlannerResult = {
  plan: PlannerStep[];
  required_tools: string[];
  recommended_model: string;
  risk_level: "low" | "medium" | "high";
};

export type Goal = {
  id: string;
  prompt: string;
  status: GoalStatus;
  planner: PlannerResult;
  created_at: string;
  updated_at: string;
};

export type ExecutionStep = {
  id: string;
  run_id: string;
  step_index: number;
  description: string;
  created_at: string;
  updated_at: string;
  tool_used?: string | null;
  status: StepStatus;
  logs: string;
};

export type ExecutionRun = {
  id: string;
  goal_id: string;
  status: RunStatus;
  model_used: string;
  current_step_index: number;
  started_at?: string | null;
  ended_at?: string | null;
  created_at: string;
  steps: ExecutionStep[];
};

export type ModelProvider = "gemini" | "openai" | "claude" | "groq";

export type ModelConfig = {
  id: string;
  provider: ModelProvider;
  model_name: string;
  is_default: boolean;
  status: "active" | "inactive" | "invalid";
  created_at: string;
};

export type ModelTestResult = {
  provider: ModelProvider;
  model_name: string;
  status: "ok" | "failed";
  detail: string;
};

export type Schedule = {
  id: string;
  goal_id: string;
  cron_expression: string;
  timezone: string;
  status: ScheduleStatus;
  last_run_at?: string | null;
  next_run_at?: string | null;
  created_at: string;
  updated_at: string;
};
