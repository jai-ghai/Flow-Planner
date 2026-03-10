import type {
  ExecutionRun,
  FileAsset,
  Goal,
  PlannerStep,
  MCPAppCatalogItem,
  MCPConnection,
  ModelConfig,
  ModelTestResult,
  PlannerResult,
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

  return (await response.json()) as T;
}

export const apiClient = {
  createGoal(prompt: string) {
    return request<Goal>("/goals", "POST", { prompt });
  },
  getGoal(goalId: string) {
    return request<Goal>(`/goals/${goalId}`);
  },
  regeneratePlan(goalId: string) {
    return request<PlannerResult>(`/goals/${goalId}/plan`, "POST");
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
  listMcpConnections() {
    return request<MCPConnection[]>("/mcp/connections");
  },
  listMcpCatalog() {
    return request<MCPAppCatalogItem[]>("/mcp/connections/catalog");
  },
  createMcpConnection(payload: {
    name: string;
    base_url: string;
    auth_type: "oauth2" | "api_key" | "none";
    auth_data: Record<string, unknown>;
    scopes: string[];
  }) {
    return request<MCPConnection>("/mcp/connections", "POST", payload);
  },
  checkMcpHealth(connectionId: string) {
    return request<{ connection_id: string; status: string; latency_ms?: number; detail?: string }>(
      `/mcp/connections/${connectionId}/health`
    );
  },
  listModels() {
    return request<ModelConfig[]>("/models");
  },
  createModel(payload: {
    provider: "gemini" | "openai" | "claude" | "groq";
    model_name: string;
    api_key: string;
    is_default: boolean;
  }) {
    return request<ModelConfig>("/models", "POST", payload);
  },
  testModel(payload: { provider: "gemini" | "openai" | "claude" | "groq"; model_name: string; api_key: string }) {
    return request<ModelTestResult>("/models/test", "POST", payload);
  },
  listSchedules() {
    return request<Schedule[]>("/schedules");
  },
  getGoogleDriveConnectUrl() {
    return request<{ provider: string; authorization_url: string; state: string }>(
      "/integrations/google-drive/connect-url"
    );
  },
  getGoogleDriveStatus() {
    return request<{ provider: string; connected: boolean; expires_at?: string | null }>(
      "/integrations/google-drive/status"
    );
  },
  async uploadFile(file: File): Promise<FileAsset> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${API_BASE_URL}/files/upload`, {
      method: "POST",
      body: formData
    });
    if (!response.ok) {
      throw new Error(await response.text());
    }
    return (await response.json()) as FileAsset;
  },
  uploadFileToGoogleDrive(fileId: string, folderId?: string) {
    return request<{ file_id: string; provider: "google_drive"; external_id: string; status: string }>(
      `/files/${fileId}/google-drive`,
      "POST",
      { folder_id: folderId ?? null }
    );
  },
  listFiles() {
    return request<FileAsset[]>("/files");
  }
};
