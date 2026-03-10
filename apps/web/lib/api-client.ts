import type {
  ExecutionRun,
  Goal,
  ModelProvider,
  PlannerStep,
  ModelConfig,
  ModelTestResult,
  Schedule
} from "@/lib/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api";

type JsonBody = Record<string, unknown> | undefined;

async function request<T>(path: string, method = "GET", body?: JsonBody): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store"
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`API ${method} ${path} failed: ${message}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  listGoals() {
    return request<Goal[]>("/goals");
  },
  createGoal(prompt: string) {
    return request<Goal>("/goals", "POST", { prompt });
  },
  getGoal(goalId: string) {
    return request<Goal>(`/goals/${goalId}`);
  },
  regeneratePlan(goalId: string) {
    return request<Goal>(`/goals/${goalId}/plan`, "POST");
  },
  updateGoalPlan(
    goalId: string,
    payload: {
      plan: PlannerStep[];
      required_tools: string[];
      recommended_model?: string;
      risk_level?: "low" | "medium" | "high";
    }
  ) {
    return request<Goal>(`/goals/${goalId}/plan`, "PUT", payload);
  },
  createRun(goalId: string, modelOverride?: string) {
    return request<ExecutionRun>("/runs", "POST", {
      goal_id: goalId,
      model_override: modelOverride
    });
  },
  listRuns(status?: string) {
    return request<ExecutionRun[]>(`/runs${status ? `?status=${status}` : ""}`);
  },
  getRun(runId: string) {
    return request<ExecutionRun>(`/runs/${runId}`);
  },
  cancelRun(runId: string) {
    return request<ExecutionRun>(`/runs/${runId}/cancel`, "POST");
  },
  retryRun(runId: string) {
    return request<ExecutionRun>(`/runs/${runId}/retry`, "POST");
  },
  listModels() {
    return request<ModelConfig[]>("/models");
  },
  createModel(payload: {
    provider: ModelProvider;
    model_name: string;
    api_key: string;
    is_default: boolean;
  }) {
    return request<ModelConfig>("/models", "POST", payload);
  },
  testModel(payload: { provider: ModelProvider; model_name: string; api_key: string }) {
    return request<ModelTestResult>("/models/test", "POST", payload);
  },
  listSchedules() {
    return request<Schedule[]>("/schedules");
  },
  createSchedule(payload: {
    goal_id: string;
    cron_expression: string;
    timezone: string;
  }) {
    return request<Schedule>("/schedules", "POST", payload);
  },
  updateSchedule(
    scheduleId: string,
    payload: {
      cron_expression?: string;
      timezone?: string;
      status?: "enabled" | "disabled";
    }
  ) {
    return request<Schedule>(`/schedules/${scheduleId}`, "PATCH", payload);
  },
  deleteSchedule(scheduleId: string) {
    return request<void>(`/schedules/${scheduleId}`, "DELETE");
  }
};
