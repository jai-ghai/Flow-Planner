import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { sampleGoal, sampleSchedules } from "@/lib/mock-data";

export default function SchedulerPage() {
  return (
    <section>
      <PageHeader
        title="Scheduler"
        description="Automate recurring execution runs with cron schedules."
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Active Schedules</h3>
          <div className="mt-3 space-y-3">
            {sampleSchedules.map((schedule) => (
              <div key={schedule.id} className="rounded-xl border border-[#e6decf] bg-white p-3 text-sm">
                <div className="flex items-center justify-between">
                  <strong>{schedule.cron_expression}</strong>
                  <StatusPill value={schedule.status} />
                </div>
                <p className="mt-1 text-xs muted">Goal: {schedule.goal_id}</p>
                <p className="mt-1 text-xs muted">Timezone: {schedule.timezone}</p>
                <p className="mt-1 text-xs muted">Next run: {schedule.next_run_at}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Create Schedule</h3>
          <form className="mt-3 space-y-3 text-sm">
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              defaultValue={sampleGoal.id}
              placeholder="Goal ID"
            />
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              defaultValue="0 9 * * MON-FRI"
              placeholder="Cron expression"
            />
            <input
              className="w-full rounded-lg border border-[#e6decf] p-2"
              defaultValue="Asia/Kolkata"
              placeholder="Timezone"
            />
            <button type="button" className="rounded-lg bg-[#0f766e] px-3 py-2 font-semibold text-white">
              Save Schedule
            </button>
          </form>
        </article>
      </div>
    </section>
  );
}
