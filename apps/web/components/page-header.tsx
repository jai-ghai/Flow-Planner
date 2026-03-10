import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description: string;
  rightSlot?: ReactNode;
};

export function PageHeader({ title, description, rightSlot }: PageHeaderProps) {
  return (
    <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="font-heading text-2xl font-bold">{title}</h2>
        <p className="mt-1 text-sm muted">{description}</p>
      </div>
      {rightSlot}
    </header>
  );
}
