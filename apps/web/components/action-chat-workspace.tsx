"use client";

import { Loader2, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { apiClient } from "@/lib/api-client";
import type { ExecutionRun, Goal, ModelConfig, PlannerStep } from "@/lib/types";

export function ActionChatWorkspace() {
  const [prompt, setPrompt] = useState("");
  const [goal, setGoal] = useState<Goal | null>(null);
  const [steps, setSteps] = useState<PlannerStep[]>([]);
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [run, setRun] = useState<ExecutionRun | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modelOptions = useMemo(() => {
    const options = models.map((model) => model.model_name);
    if (selectedModel && !options.includes(selectedModel)) {
      options.unshift(selectedModel);
    }
    return Array.from(new Set(options));
  }, [models, selectedModel]);

  async function loadModels() {
    const modelList = await apiClient.listModels().catch(() => []);
    setModels(modelList);
  }

  useEffect(() => {
    void loadModels();
  }, []);

  async function generatePlan() {
    if (!prompt.trim()) return;
    setError(null);
    setRun(null);
    setIsPlanning(true);
    try {
      const nextGoal = await apiClient.createGoal(prompt.trim());
      setGoal(nextGoal);
      setSteps(nextGoal.planner.plan);
      setSelectedModel(nextGoal.planner.recommended_model);
      setIsDirty(false);
      await loadModels();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to generate plan");
    } finally {
      setIsPlanning(false);
    }
  }

  function updateStep(
    index: number,
    field: "description" | "tool_hint" | "expected_output",
    value: string
  ) {
    const normalized = field === "description" ? value : value.trim() ? value.trim() : null;
    setSteps((prev) =>
      prev.map((step, stepIndex) =>
        stepIndex === index ? { ...step, [field]: normalized } : step
      )
    );
    setIsDirty(true);
  }

  function addStep() {
    setSteps((prev) => [
      ...prev,
      {
        step_index: prev.length,
        description: "Add a new task step",
        tool_hint: "",
        expected_output: ""
      }
    ]);
    setIsDirty(true);
  }

  function deleteStep(index: number) {
    setSteps((prev) =>
      prev
        .filter((_, stepIndex) => stepIndex !== index)
        .map((step, stepIndex) => ({ ...step, step_index: stepIndex }))
    );
    setIsDirty(true);
  }

  async function savePlanEdits() {
    if (!goal) return;
    setError(null);
    setIsSavingPlan(true);
    try {
      const payloadSteps = steps.map((step, index) => ({
        step_index: index,
        description: step.description,
        tool_hint: step.tool_hint?.trim() || null,
        expected_output: step.expected_output?.trim() || null
      }));
      const requiredTools = Array.from(
        new Set(
          payloadSteps
            .map((step) => step.tool_hint || "")
            .map((item) => item.trim().toLowerCase())
            .filter(Boolean)
        )
      );
      const updated = await apiClient.updateGoalPlan(goal.id, {
        plan: payloadSteps,
        required_tools: requiredTools,
        recommended_model: selectedModel || goal.planner.recommended_model,
        risk_level: goal.planner.risk_level
      });
      setGoal(updated);
      setSteps(updated.planner.plan);
      setIsDirty(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to save plan");
    } finally {
      setIsSavingPlan(false);
    }
  }

  async function executePlan() {
    if (!goal) return;
    if (isDirty) {
      await savePlanEdits();
    }
    setError(null);
    setIsExecuting(true);
    try {
      const runResult = await apiClient.createRun(goal.id, selectedModel || undefined);
      setRun(runResult);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Execution failed");
    } finally {
      setIsExecuting(false);
    }
  }

  async function regenerateCurrentPlan() {
    if (!goal) {
      await generatePlan();
      return;
    }
    setError(null);
    setIsPlanning(true);
    try {
      const refreshed = await apiClient.regeneratePlan(goal.id);
      setGoal(refreshed);
      setSteps(refreshed.planner.plan);
      setSelectedModel(refreshed.planner.recommended_model);
      setIsDirty(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to regenerate plan");
    } finally {
      setIsPlanning(false);
    }
  }

  useEffect(() => {
    if (!run) return;
    const doneStatuses = new Set(["completed", "failed", "cancelled"]);
    if (doneStatuses.has(run.status)) return;

    const interval = setInterval(async () => {
      try {
        const latest = await apiClient.getRun(run.id);
        setRun(latest);
      } catch {
        clearInterval(interval);
      }
    }, 1800);

    return () => clearInterval(interval);
  }, [run]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const goalId = params.get("goalId");
    if (!goalId) return;
    const currentGoalId = goalId;
    let cancelled = false;

    async function restoreGoal() {
      setError(null);
      try {
        const existingGoal = await apiClient.getGoal(currentGoalId);
        if (cancelled) return;
        setGoal(existingGoal);
        setSteps(existingGoal.planner.plan);
        setSelectedModel(existingGoal.planner.recommended_model);
        setPrompt(existingGoal.prompt);
        setIsDirty(false);
        await loadModels();
      } catch (requestError) {
        if (cancelled) return;
        setError(requestError instanceof Error ? requestError.message : "Failed to open planner");
      }
    }

    void restoreGoal();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section>
      <PageHeader
        title="Action Chat"
        description="Create action plan, edit steps, and execute task workflow using Gemini."
        rightSlot={run ? <StatusPill value={run.status} /> : undefined}
      />

      {!goal && (
        <div className="flex min-h-[75vh] items-center justify-center">
          <article className="w-full max-w-3xl text-center">
            <h1 className="font-heading text-5xl font-bold tracking-tight">Action Planner</h1>
            <p className="mt-3 text-sm muted">
              Describe the action. AI creates a structured plan and task workflow.
            </p>

            <div className="mt-8 rounded-full border border-[#e6decf] bg-white p-2 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
              <div className="flex items-center gap-2">
                <input
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder="Build a gym landing page design system and prepare implementation tasks."
                  className="w-full rounded-full border-0 px-4 py-3 text-sm outline-none"
                />
                <button
                  onClick={generatePlan}
                  disabled={isPlanning}
                  className="rounded-full bg-[#f97316] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {isPlanning ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate"}
                </button>
              </div>
            </div>
            {error && <p className="mt-3 text-xs text-[#b91c1c]">{error}</p>}
          </article>
        </div>
      )}

      {goal && (
        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <article className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold">Action Plan (Editable)</h3>
              <button
                onClick={addStep}
                className="inline-flex items-center gap-1 rounded-lg bg-[#eef2ff] px-3 py-2 text-xs font-semibold text-[#1e3a8a]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Step
              </button>
            </div>
            <div className="space-y-3">
              {steps.map((step, index) => (
                <div key={`${step.step_index}-${index}`} className="rounded-xl border border-[#e6decf] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#64748b]">
                      Step {index + 1}
                    </p>
                    <button
                      onClick={() => deleteStep(index)}
                      className="rounded-md p-1 text-[#b91c1c] hover:bg-[#fee2e2]"
                      title="Delete step"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    value={step.description}
                    onChange={(event) => updateStep(index, "description", event.target.value)}
                    className="w-full rounded-lg border border-[#e6decf] p-2 text-sm"
                    rows={2}
                  />
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    <input
                      value={step.tool_hint ?? ""}
                      onChange={(event) => updateStep(index, "tool_hint", event.target.value)}
                      placeholder="Task tag (optional)"
                      className="rounded-lg border border-[#e6decf] p-2 text-xs"
                    />
                    <input
                      value={step.expected_output ?? ""}
                      onChange={(event) => updateStep(index, "expected_output", event.target.value)}
                      placeholder="Expected output"
                      className="rounded-lg border border-[#e6decf] p-2 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={savePlanEdits}
                disabled={isSavingPlan}
                className="rounded-lg bg-[#0f766e] px-3 py-2 text-sm font-semibold text-white"
              >
                {isSavingPlan ? "Saving..." : "Save Plan"}
              </button>
              <button
                onClick={() => void regenerateCurrentPlan()}
                disabled={isPlanning}
                className="rounded-lg bg-[#f2ecdf] px-3 py-2 text-sm font-semibold text-[#374151]"
              >
                {isPlanning ? "Regenerating..." : "Regenerate Plan"}
              </button>
            </div>
          </article>

          <article className="panel p-4">
            <h3 className="font-heading text-lg font-bold">Execution</h3>
            <div className="mt-3 space-y-3 text-sm">
              <div>
                <p className="mb-1 text-xs uppercase tracking-[0.08em] muted">Model</p>
                <select
                  value={selectedModel}
                  onChange={(event) => {
                    setSelectedModel(event.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full rounded-lg border border-[#e6decf] p-2"
                >
                  {modelOptions.map((modelName) => (
                    <option key={modelName} value={modelName}>
                      {modelName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-[#fff7ed] p-3">
                <p className="text-xs muted">Goal</p>
                <p className="mt-1 text-sm">{goal.prompt}</p>
                <p className="mt-2 text-xs muted">
                  Risk Level: <span className="font-semibold">{goal.planner.risk_level}</span>
                </p>
              </div>

              <button
                onClick={executePlan}
                disabled={isExecuting}
                className="w-full rounded-lg bg-[#f97316] px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                {isExecuting ? "Queueing Execution..." : "Execute Plan"}
              </button>

              {run && (
                <div className="rounded-xl bg-[#0b1220] p-3 font-mono text-xs text-[#dbeafe]">
                  <p>[run] status={run.status} model={run.model_used}</p>
                  {run.steps.map((step) => (
                    <p key={step.id}>
                      [{step.status}] Step {step.step_index + 1}: {step.logs || "pending"}
                    </p>
                  ))}
                </div>
              )}
              {error && <p className="text-xs text-[#b91c1c]">{error}</p>}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
