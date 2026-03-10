"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/action-chat", label: "Action Chat", short: "AC" },
  { href: "/mcp-marketplace", label: "MCP Marketplace", short: "MCP" },
  { href: "/models", label: "Model Management", short: "ML" },
  { href: "/runs", label: "Runs Dashboard", short: "RUN" },
  { href: "/scheduler", label: "Scheduler", short: "SCH" },
  { href: "/settings", label: "Settings", short: "SET" }
];

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="border-r border-[#e6decf] px-3 py-4">
      <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"}`}>
        {!collapsed && (
          <div>
            <h1 className="font-heading text-lg font-bold">Action Flow AI</h1>
            <p className="text-xs muted">Execution-first AI orchestration</p>
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          className="rounded-lg border border-[#e6decf] bg-white p-2 text-[#334155] hover:bg-[#f8f3e9]"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="mt-5 flex flex-col gap-1">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "rounded-xl px-3 py-2 text-sm transition-colors",
                collapsed ? "text-center" : "",
                active
                  ? "bg-[#fff3e9] text-[#c2410c] font-semibold"
                  : "text-[#5b6474] hover:bg-[#f2ecdf] hover:text-[#0f172a]"
              ].join(" ")}
              title={item.label}
            >
              {collapsed ? item.short : item.label}
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <section className="panel mt-8 p-3">
          <p className="text-xs uppercase tracking-[0.1em] muted">Workspace</p>
          <p className="mt-1 text-sm font-semibold">Product Studio</p>
        </section>
      )}
    </aside>
  );
}
