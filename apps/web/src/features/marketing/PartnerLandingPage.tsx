import React from "react";
import { Link } from "react-router-dom";
import { BarChart3, Layers, ShieldCheck } from "lucide-react";

export function PartnerLandingPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <header className="rounded-2xl border border-border bg-surface-elevated p-8">
        <h1 className="text-3xl font-extrabold text-content sm:text-4xl">
          Host your next event on UrTicketBuddy
        </h1>
        <p className="mt-3 max-w-2xl text-base text-content-muted">
          Build custom 5,000+ seat venue layouts, manage gate scanners, and
          track real-time entry velocity from one studio.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/organizer"
            className="focus-ring rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Apply as an Organizer
          </Link>
          <Link
            to="/about"
            className="focus-ring rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-content hover:bg-surface-muted"
          >
            Learn More
          </Link>
        </div>
      </header>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface-elevated p-6">
          <Layers className="h-6 w-6 text-brand-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-content">
            Parametric Venue Studio
          </h2>
          <p className="mt-1 text-sm text-content-muted">
            Generate grids, curved arcs, and table clusters with tier pricing
            and undo/redo history.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-elevated p-6">
          <ShieldCheck className="h-6 w-6 text-brand-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-content">
            Gate Scanner Accounts
          </h2>
          <p className="mt-1 text-sm text-content-muted">
            Provision tenant-scoped gate staff credentials for fast mobile QR
            verification.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-elevated p-6">
          <BarChart3 className="h-6 w-6 text-brand-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-content">
            Live Analytics
          </h2>
          <p className="mt-1 text-sm text-content-muted">
            Monitor ticket revenue, hold drop-off, resale volume, and 5-minute
            entry velocity.
          </p>
        </div>
      </section>
    </div>
  );
}

export default PartnerLandingPage;
