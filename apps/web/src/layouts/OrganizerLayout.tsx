import React from "react";
import { Link, Outlet } from "react-router-dom";

export function OrganizerLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-content md:flex-row">
      <aside className="w-full border-b border-border bg-surface-elevated p-4 md:w-64 md:border-b-0 md:border-r">
        <Link
          to="/"
          className="focus-ring block rounded text-lg font-bold text-content"
        >
          Organizer Studio
        </Link>
        <nav
          aria-label="Organizer"
          className="mt-6 flex flex-row gap-3 md:flex-col"
        >
          <Link
            to="/organizer"
            className="focus-ring rounded px-2 py-1.5 text-sm hover:bg-surface-muted"
          >
            Dashboard
          </Link>
          <Link
            to="/organizer/venues/new"
            className="focus-ring rounded px-2 py-1.5 text-sm hover:bg-surface-muted"
          >
            Venue Builder
          </Link>
          <Link
            to="/organizer/events"
            className="focus-ring rounded px-2 py-1.5 text-sm hover:bg-surface-muted"
          >
            Events
          </Link>
          <Link
            to="/organizer/gate-staff"
            className="focus-ring rounded px-2 py-1.5 text-sm hover:bg-surface-muted"
          >
            Gate Staff
          </Link>
        </nav>
      </aside>
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
