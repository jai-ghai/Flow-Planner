"use client";

import { PageHeader } from "@/components/page-header";

export function SettingsWorkspace() {
  return (
    <section>
      <PageHeader
        title="Workspace Settings"
        description="Planner and task execution preferences for this workspace."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Planner Defaults</h3>
          <form className="mt-3 space-y-3 text-sm">
            <label className="block">
              <span className="mb-1 block muted">Default Planning Model</span>
              <input className="w-full rounded-lg border border-[#e6decf] p-2" defaultValue="gemini-2.0-flash" />
            </label>
            <label className="block">
              <span className="mb-1 block muted">Plan Step Range</span>
              <select className="w-full rounded-lg border border-[#e6decf] p-2">
                <option>4-8 steps</option>
                <option>6-10 steps</option>
                <option>3-5 steps</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block muted">Risk Policy</span>
              <select className="w-full rounded-lg border border-[#e6decf] p-2">
                <option>balanced</option>
                <option>strict</option>
                <option>permissive</option>
              </select>
            </label>
          </form>
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Execution Defaults</h3>
          <form className="mt-3 space-y-3 text-sm">
            <label className="block">
              <span className="mb-1 block muted">Execution Mode</span>
              <select className="w-full rounded-lg border border-[#e6decf] p-2">
                <option>queue</option>
                <option>inline</option>
                <option>celery</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block muted">Max Retry Per Run</span>
              <input className="w-full rounded-lg border border-[#e6decf] p-2" defaultValue="3" />
            </label>
            <label className="block">
              <span className="mb-1 block muted">Task Output Style</span>
              <select className="w-full rounded-lg border border-[#e6decf] p-2">
                <option>concise</option>
                <option>detailed</option>
              </select>
            </label>
          </form>
        </article>
      </div>
    </section>
  );
}
