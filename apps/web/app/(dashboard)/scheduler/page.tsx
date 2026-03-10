"use client";

import { FormEvent, useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { apiClient } from "@/lib/api-client";
import type { Goal, Schedule } from "@/lib/types";

export default function SchedulerPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalId, setGoalId] = useState("");
  const [cronExpression, setCronExpression] = useState("0 9 * * MON-FRI");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setError(null);
    setLoading(true);
    try {
      const [goalRows, scheduleRows] = await Promise.all([apiClient.listGoals(), apiClient.listSchedules()]);
      setGoals(goalRows);
      setSchedules(scheduleRows);
      if (!goalId && goalRows.length > 0) {
        setGoalId(goalRows[0].id);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to load scheduler data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function submitSchedule(event: FormEvent) {
    event.preventDefault();
    if (!goalId.trim() || !cronExpression.trim()) return;
    setError(null);
    setIsSaving(true);
    try {
      await apiClient.createSchedule({
        goal_id: goalId.trim(),
        cron_expression: cronExpression.trim(),
        timezone: timezone.trim() || "UTC"
      });
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to create schedule");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleSchedule(schedule: Schedule) {
    setError(null);
    try {
      await apiClient.updateSchedule(schedule.id, {
        status: schedule.status === "enabled" ? "disabled" : "enabled"
      });
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to update schedule");
    }
  }

  async function removeSchedule(scheduleId: string) {
    setError(null);
    try {
      await apiClient.deleteSchedule(scheduleId);
      await loadData();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to delete schedule");
    }
  }

  return (
    <section>
      <PageHeader title="Scheduler" description="Automate recurring plan execution with cron schedules." />

      {error && <p className="mb-3 text-xs text-[#b91c1c]">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <article className="panel p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-bold">Active Schedules</h3>
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-lg border border-[#e6decf] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155]"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
          <div className="mt-3 space-y-3">
            {schedules.map((schedule) => (
              <div key={schedule.id} className="rounded-xl border border-[#e6decf] bg-white p-3 text-sm">
                <div className="flex items-center justify-between">
                  <strong>{schedule.cron_expression}</strong>
                  <StatusPill value={schedule.status} />
                </div>
                <p className="mt-1 text-xs muted">Goal: {schedule.goal_id}</p>
                <p className="mt-1 text-xs muted">Timezone: {schedule.timezone}</p>
                <p className="mt-1 text-xs muted">Next run: {schedule.next_run_at ?? "n/a"}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleSchedule(schedule)}
                    className="rounded-lg bg-[#e0f2fe] px-3 py-2 text-xs font-semibold text-[#0369a1]"
                  >
                    {schedule.status === "enabled" ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeSchedule(schedule.id)}
                    className="rounded-lg bg-[#fee2e2] px-3 py-2 text-xs font-semibold text-[#b91c1c]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}

            {schedules.length === 0 && <p className="text-sm muted">No schedules yet.</p>}
          </div>
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Create Schedule</h3>
          <form className="mt-3 space-y-3 text-sm" onSubmit={(event) => void submitSchedule(event)}>
            <select
              className="w-full rounded-lg border border-[#e6decf] p-2"
              value={goalId}
              onChange={(event) => setGoalId(event.target.value)}
            >
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.id} - {goal.prompt.slice(0, 60)}
                </option>
              ))}
            </select>
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              value={cronExpression}
              onChange={(event) => setCronExpression(event.target.value)}
              placeholder="Cron expression"
            />
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              value={timezone}
              onChange={(event) => setTimezone(event.target.value)}
              placeholder="Timezone"
            />
            <button
              type="submit"
              disabled={isSaving || !goalId}
              className="rounded-lg bg-[#0f766e] px-3 py-2 font-semibold text-white disabled:opacity-40"
            >
              {isSaving ? "Saving..." : "Save Schedule"}
            </button>
          </form>
        </article>
      </div>
    </section>
  );
}
