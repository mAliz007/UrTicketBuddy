import React from "react";
import { Link, Outlet } from "react-router-dom";

export function GateLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-content">
      <header className="border-b border-border bg-surface-elevated px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Link
            to="/gate"
            className="focus-ring rounded font-bold text-content"
          >
            Gate Scanner
          </Link>
          <Link
            to="/"
            className="focus-ring rounded text-xs text-content-muted hover:text-content"
          >
            Exit
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 p-4">
        <Outlet />
      </main>
    </div>
  );
}
