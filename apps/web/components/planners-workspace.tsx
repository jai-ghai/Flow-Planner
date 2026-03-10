"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { apiClient } from "@/lib/api-client";
import type { Goal } from "@/lib/types";

export function PlannersWorkspace() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function loadGoals() {
    setError(null);
    try {
      const rows = await apiClient.listGoals();
      setGoals(rows);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load planners");
    }
  }

  useEffect(() => {
    void loadGoals();
  }, []);

  return (
    <section>
      <PageHeader
        title="Planners"
        description="See all generated planners and continue work from any plan."
      />

      {error && <p className="mb-3 text-xs text-[#b91c1c]">{error}</p>}

      <div className="space-y-3">
        {goals.map((goal) => (
          <article key={goal.id} className="panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-[0.08em] muted">Planner ID</p>
                <p className="text-sm font-semibold">{goal.id}</p>
              </div>
              <StatusPill value={goal.status} />
            </div>
            <p className="mt-3 text-sm">{goal.prompt}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-[#f2ecdf] px-2 py-1">
                Steps: {goal.planner.plan.length}
              </span>
              <span className="rounded-full bg-[#f2ecdf] px-2 py-1">
                Task Tags: {goal.planner.required_tools.join(", ") || "none"}
              </span>
              <span className="rounded-full bg-[#f2ecdf] px-2 py-1">
                Model: {goal.planner.recommended_model}
              </span>
            </div>
            <div className="mt-4 flex gap-2">
              <Link
                href={`/action-chat?goalId=${goal.id}`}
                className="rounded-lg bg-[#f97316] px-3 py-2 text-xs font-semibold text-white"
              >
                Continue Planner
              </Link>
            </div>
          </article>
        ))}
        {goals.length === 0 && (
          <article className="panel p-6 text-center">
            <p className="text-sm muted">No planners found. Create one from Action Chat.</p>
            <Link
              href="/action-chat"
              className="mt-3 inline-block rounded-lg bg-[#f97316] px-3 py-2 text-xs font-semibold text-white"
            >
              Open Action Chat
            </Link>
          </article>
        )}
      </div>
    </section>
  );
}
