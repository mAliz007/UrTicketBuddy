import React from "react";
import { Badge } from "@/components/ui";

export interface ShellPlaceholderPageProps {
  title: string;
  description: string;
  ticket?: string;
}

export function ShellPlaceholderPage({
  title,
  description,
  ticket,
}: ShellPlaceholderPageProps) {
  return (
    <section className="rounded-md border border-border-strong bg-surface-elevated p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="heading-xl text-2xl text-content">{title}</h1>
        {ticket && <Badge variant="brand">{ticket}</Badge>}
      </div>
      <p className="mt-2 text-sm text-content-muted">{description}</p>
    </section>
  );
}

export default ShellPlaceholderPage;
