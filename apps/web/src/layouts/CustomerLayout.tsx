import React from "react";
import { Link, Outlet } from "react-router-dom";

export function CustomerLayout() {
  return (
    <div className="min-h-screen bg-surface text-content">
      <header className="border-b border-border bg-surface-elevated">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus-ring rounded font-bold text-content">
            UrTicketBuddy
          </Link>
          <nav
            aria-label="Customer"
            className="flex items-center gap-4 text-sm"
          >
            <Link
              to="/wallet"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Wallet
            </Link>
            <Link
              to="/account"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Account
            </Link>
            <Link
              to="/resale"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Resale
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
