"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { apiClient } from "@/lib/api-client";
import type { ExecutionRun, RunStatus } from "@/lib/types";

const runFilters: Array<{ label: string; value: "all" | RunStatus }> = [
  { label: "All", value: "all" },
  { label: "Running", value: "running" },
  { label: "Completed", value: "completed" },
  { label: "Failed", value: "failed" },
  { label: "Cancelled", value: "cancelled" }
];

export default function RunsPage() {
  const [runs, setRuns] = useState<ExecutionRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>("");
  const [filter, setFilter] = useState<"all" | RunStatus>("all");
  const [loading, setLoading] = useState(false);
  const [actingRunId, setActingRunId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedRun = useMemo(
    () => runs.find((run) => run.id === selectedRunId) ?? runs[0] ?? null,
    [runs, selectedRunId]
  );

  async function loadRuns() {
    setError(null);
    setLoading(true);
    try {
      const rows = await apiClient.listRuns(filter === "all" ? undefined : filter);
      setRuns(rows);
      setSelectedRunId((current) => {
        if (rows.some((run) => run.id === current)) return current;
        return rows[0]?.id ?? "";
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load runs");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRuns();
  }, [filter]);

  useEffect(() => {
    if (!selectedRun) return;
    if (!["running", "ready", "waiting"].includes(selectedRun.status)) return;

    const interval = setInterval(() => {
      void loadRuns();
    }, 2000);

    return () => clearInterval(interval);
  }, [selectedRun]);

  async function cancelSelectedRun() {
    if (!selectedRun) return;
    setError(null);
    setActingRunId(selectedRun.id);
    try {
      await apiClient.cancelRun(selectedRun.id);
      await loadRuns();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to cancel run");
    } finally {
      setActingRunId(null);
    }
  }

  async function retrySelectedRun() {
    if (!selectedRun) return;
    setError(null);
    setActingRunId(selectedRun.id);
    try {
      await apiClient.retryRun(selectedRun.id);
      await loadRuns();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to retry run");
    } finally {
      setActingRunId(null);
    }
  }

  const canCancel =
    selectedRun && ["ready", "running", "waiting"].includes(selectedRun.status);
  const canRetry =
    selectedRun && ["failed", "cancelled", "completed"].includes(selectedRun.status);

  return (
    <section>
      <PageHeader
        title="Runs Dashboard"
        description="Track real execution status, inspect step logs, and control retries/cancellation."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {runFilters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={[
              "rounded-lg px-3 py-1.5 text-xs font-semibold",
              filter === item.value ? "bg-[#f97316] text-white" : "bg-[#f2ecdf] text-[#334155]"
            ].join(" ")}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void loadRuns()}
          className="rounded-lg border border-[#e6decf] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155]"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <p className="mb-3 text-xs text-[#b91c1c]">{error}</p>}

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Runs</h3>
          <div className="mt-3 space-y-2">
            {runs.map((run) => (
              <button
                key={run.id}
                type="button"
                onClick={() => setSelectedRunId(run.id)}
                className={[
                  "w-full rounded-xl border p-3 text-left text-sm transition",
                  run.id === selectedRun?.id
                    ? "border-[#f97316] bg-[#fff7ed]"
                    : "border-[#e6decf] bg-white hover:bg-[#f9f6ef]"
                ].join(" ")}
              >
                <div className="flex items-center justify-between">
                  <strong>{run.id}</strong>
                  <StatusPill value={run.status} />
                </div>
                <p className="mt-1 text-xs muted">Goal: {run.goal_id}</p>
                <p className="mt-1 text-xs muted">Model: {run.model_used}</p>
              </button>
            ))}

            {runs.length === 0 && <p className="text-sm muted">No runs found for this filter.</p>}
          </div>
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Run Steps</h3>

          {!selectedRun && <p className="mt-3 text-sm muted">Select a run to inspect details.</p>}

          {selectedRun && (
            <>
              <div className="mt-3 rounded-xl border border-[#e6decf] bg-white p-3 text-sm">
                <div className="flex items-center justify-between">
                  <strong>{selectedRun.id}</strong>
                  <StatusPill value={selectedRun.status} />
                </div>
                <p className="mt-1 text-xs muted">Current Step: {selectedRun.current_step_index + 1}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={!canCancel || actingRunId === selectedRun.id}
                    onClick={() => void cancelSelectedRun()}
                    className="rounded-lg bg-[#fee2e2] px-3 py-2 text-xs font-semibold text-[#b91c1c] disabled:opacity-40"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canRetry || actingRunId === selectedRun.id}
                    onClick={() => void retrySelectedRun()}
                    className="rounded-lg bg-[#e0f2fe] px-3 py-2 text-xs font-semibold text-[#0369a1] disabled:opacity-40"
                  >
                    Retry
                  </button>
                </div>
              </div>

              <ul className="mt-3 space-y-2 text-sm">
                {selectedRun.steps.map((step) => (
                  <li key={step.id} className="rounded-xl border border-[#e6decf] bg-white p-3">
                    <div className="flex items-center justify-between">
                      <span>
                        Step {step.step_index + 1}: {step.description}
                      </span>
                      <StatusPill value={step.status} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#334155]">{step.logs || "No logs yet."}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
