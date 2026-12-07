import React from "react";
import { Link, Outlet } from "react-router-dom";
import { Logo } from "@/components/ui";

export function GateLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-content">
      <header className="border-b border-ink-line bg-ink px-4 py-3 text-paper">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <Link
            to="/gate"
            className="focus-ring flex items-center gap-2.5 rounded-sm text-paper"
          >
            <Logo compact />
            <span className="font-mono text-xs font-bold uppercase tracking-label">
              Gate Scanner
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-label text-paper-dim">
              <span
                aria-hidden="true"
                className="h-2 w-2 animate-blink rounded-full bg-emerald-400"
              />
              Live
            </span>
            <Link
              to="/"
              className="focus-ring rounded border border-ink-line px-2.5 py-1 font-mono text-xs uppercase tracking-label text-paper-dim hover:border-paper hover:text-paper"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
