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

export type ConnectionStatus =
  | "connected"
  | "disconnected"
  | "auth_failed"
  | "rate_limited";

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
};

export type ExecutionStep = {
  id: string;
  run_id: string;
  step_index: number;
  description: string;
  tool_used?: string | null;
  status: StepStatus;
  logs: string;
};

export type ExecutionRun = {
  id: string;
  goal_id: string;
  status: RunStatus;
  model_used: string;
  created_at: string;
  steps: ExecutionStep[];
};

export type MCPConnection = {
  id: string;
  name: string;
  base_url: string;
  auth_type: "oauth2" | "api_key" | "none";
  scopes: string[];
  status: ConnectionStatus;
  created_at: string;
};

export type MCPAppCatalogItem = {
  slug: string;
  name: string;
  tool_slug: string;
  category: string;
  description: string;
  default_auth_type: "oauth2" | "api_key" | "none";
  connect_url_hint?: string | null;
};

export type ModelConfig = {
  id: string;
  provider: "gemini" | "openai" | "claude" | "groq";
  model_name: string;
  is_default: boolean;
  status: "active" | "inactive" | "invalid";
  created_at: string;
};

export type ModelTestResult = {
  provider: "gemini" | "openai" | "claude" | "groq";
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
  next_run_at?: string | null;
};

export type FileAsset = {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  storage_path: string;
  provider: string;
  external_id?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};
