import React from "react";
import { Link } from "react-router-dom";

export function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-extrabold text-content">
          About UrTicketBuddy
        </h1>
        <p className="text-base text-content-muted">
          UrTicketBuddy is a high-concurrency event ticketing platform
          engineered for fairness, sub-second seat visibility, and anti-scalping
          protection.
        </p>
      </header>

      <section className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-6">
        <h2 className="text-xl font-semibold text-content">
          How our architecture protects fans &amp; organizers
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-content-muted">
          <li>
            <strong>Parametric Venue Builder:</strong> Organizers design grids,
            curved arcs, table clusters, and obstructions on a 60 FPS Konva
            canvas.
          </li>
          <li>
            <strong>Atomic Holds:</strong> Seat selections are locked in Redis
            for 10 minutes using Lua scripts before touching Postgres.
          </li>
          <li>
            <strong>Time-Decaying QR:</strong> Every ticket generates a fresh
            HMAC-SHA256 payload every 30 seconds using HKDF-derived keys.
          </li>
          <li>
            <strong>Fair Resale:</strong> Listings are strictly capped at 110%
            of face value, and old QR keys are immediately invalidated on sale.
          </li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/events"
          className="focus-ring rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Explore Events
        </Link>
        <Link
          to="/faq"
          className="focus-ring rounded-lg border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-content hover:bg-surface-muted"
        >
          Read FAQ
        </Link>
      </div>
    </article>
  );
}

export default AboutPage;
