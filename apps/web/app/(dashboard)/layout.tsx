"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { Sidebar } from "@/components/sidebar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className={`grid min-h-screen grid-cols-1 ${
        collapsed ? "md:grid-cols-[88px_1fr]" : "md:grid-cols-[260px_1fr]"
      }`}
    >
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((prev) => !prev)} />
      <main className="p-4 sm:p-6">{children}</main>
    </div>
  );
}
