"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { apiClient } from "@/lib/api-client";
import type { ModelConfig, ModelTestResult } from "@/lib/types";

export function ModelManagementWorkspace() {
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [provider, setProvider] = useState<"gemini" | "openai" | "claude" | "groq">("gemini");
  const [modelName, setModelName] = useState("gemini-2.5-pro");
  const [apiKey, setApiKey] = useState("");
  const [isDefault, setIsDefault] = useState(true);
  const [testResult, setTestResult] = useState<ModelTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadModels() {
    try {
      const rows = await apiClient.listModels();
      setModels(rows);
    } catch {
      setModels([]);
    }
  }

  useEffect(() => {
    void loadModels();
  }, []);

  async function testConnection() {
    setError(null);
    setTestResult(null);
    try {
      const result = await apiClient.testModel({
        provider,
        model_name: modelName,
        api_key: apiKey
      });
      setTestResult(result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Model test failed");
    }
  }

  async function saveModel() {
    setError(null);
    try {
      await apiClient.createModel({
        provider,
        model_name: modelName,
        api_key: apiKey,
        is_default: isDefault
      });
      setApiKey("");
      setTestResult(null);
      await loadModels();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Model save failed");
    }
  }

  return (
    <section>
      <PageHeader
        title="Model Management"
        description="Configure and validate model providers. Gemini should be connected first."
      />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Configured Models</h3>
          <div className="mt-3 space-y-3">
            {models.length === 0 && <p className="text-sm muted">No models configured.</p>}
            {models.map((model) => (
              <div key={model.id} className="rounded-xl border border-[#e6decf] bg-white p-3 text-sm">
                <div className="flex items-center justify-between">
                  <strong>
                    {model.provider} / {model.model_name}
                  </strong>
                  <StatusPill value={model.status} />
                </div>
                <p className="mt-2 text-xs muted">{model.is_default ? "Default model" : "Fallback model"}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Add Provider Key</h3>
          <form
            className="mt-3 space-y-3 text-sm"
            onSubmit={(event) => {
              event.preventDefault();
              void saveModel();
            }}
          >
            <select
              value={provider}
              onChange={(event) => setProvider(event.target.value as typeof provider)}
              className="w-full rounded-lg border border-[#e6decf] p-2"
            >
              <option value="gemini">gemini</option>
              <option value="openai">openai</option>
              <option value="claude">claude</option>
              <option value="groq">groq</option>
            </select>
            <input
              value={modelName}
              onChange={(event) => setModelName(event.target.value)}
              className="w-full rounded-lg border border-[#e6decf] p-2"
              placeholder="model_name"
            />
            <input
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              className="w-full rounded-lg border border-[#e6decf] p-2"
              placeholder="api_key"
              type="password"
            />
            <label className="flex items-center gap-2 text-sm">
              <input checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} type="checkbox" />
              Set as default
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void testConnection()}
                className="rounded-lg bg-[#0f766e] px-3 py-2 font-semibold text-white"
              >
                Test Key
              </button>
              <button type="submit" className="rounded-lg bg-[#f97316] px-3 py-2 font-semibold text-white">
                Save Model
              </button>
            </div>
            {testResult && (
              <p className={`text-xs ${testResult.status === "ok" ? "text-[#15803d]" : "text-[#b91c1c]"}`}>
                {testResult.detail}
              </p>
            )}
            {error && <p className="text-xs text-[#b91c1c]">{error}</p>}
          </form>
        </article>
      </div>
    </section>
  );
}
