import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { sampleRun } from "@/lib/mock-data";

export default function RunsPage() {
  return (
    <section>
      <PageHeader
        title="Runs Dashboard"
        description="Track execution status, inspect logs, and control retries or cancellation."
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Runs</h3>
          <div className="mt-3 rounded-xl border border-[#e6decf] bg-white p-3 text-sm">
            <div className="flex items-center justify-between">
              <strong>{sampleRun.id}</strong>
              <StatusPill value={sampleRun.status} />
            </div>
            <p className="mt-1 text-xs muted">Goal: {sampleRun.goal_id}</p>
            <p className="mt-1 text-xs muted">Model: {sampleRun.model_used}</p>
            <div className="mt-3 flex gap-2">
              <button className="rounded-lg bg-[#fee2e2] px-3 py-2 text-xs font-semibold text-[#b91c1c]">
                Cancel
              </button>
              <button className="rounded-lg bg-[#e0f2fe] px-3 py-2 text-xs font-semibold text-[#0369a1]">
                Retry Failed
              </button>
            </div>
          </div>
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Run Steps</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {sampleRun.steps.map((step) => (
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
        </article>
      </div>
    </section>
  );
}
