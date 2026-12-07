import React from "react";
import { Link, Outlet } from "react-router-dom";

export function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-content md:flex-row">
      <aside className="w-full border-b border-border bg-surface-elevated p-4 md:w-64 md:border-b-0 md:border-r">
        <Link
          to="/admin"
          className="focus-ring block rounded text-lg font-bold text-content"
        >
          Admin Console
        </Link>
        <nav
          aria-label="Admin"
          className="mt-6 flex flex-row gap-3 md:flex-col"
        >
          <Link
            to="/admin"
            className="focus-ring rounded px-2 py-1.5 text-sm hover:bg-surface-muted"
          >
            Overview
          </Link>
          <Link
            to="/"
            className="focus-ring rounded px-2 py-1.5 text-sm text-content-muted hover:bg-surface-muted"
          >
            Public Site
          </Link>
        </nav>
      </aside>
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
