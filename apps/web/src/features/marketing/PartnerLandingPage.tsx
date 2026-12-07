import React from "react";
import { Link } from "react-router-dom";
import { Badge, buttonClasses } from "@/components/ui";

const CAPABILITIES = [
  {
    num: "01",
    tag: "60 FPS Canvas",
    title: "Parametric Venue Studio",
    body: "Generate grids, curved arcs, and table clusters with tier pricing, obstructions, and full undo/redo history.",
  },
  {
    num: "02",
    tag: "Turnstile Ready",
    title: "Gate Scanner Accounts",
    body: "Provision tenant-scoped gate staff credentials for fast mobile QR verification with instant replay protection.",
  },
  {
    num: "03",
    tag: "Real-Time Telemetry",
    title: "Live Analytics",
    body: "Monitor gross revenue, seat occupancy, hold drop-off, resale volume, and 5-minute entry velocity.",
  },
];

export function PartnerLandingPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12">
      <header className="dot-grid rounded-md border border-border-strong bg-surface-elevated p-8 sm:p-10">
        <p className="eyebrow">Venue Partners &amp; Promoters</p>
        <h1 className="display-xl mt-4 text-4xl text-content sm:text-5xl">
          Host your next event on UrTicketBuddy
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-content-muted">
          Build custom 5,000+ seat venue layouts, manage gate scanners, and
          track real-time entry velocity from one studio.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/organizer" className={buttonClasses("primary", "lg")}>
            Apply as an Organizer
          </Link>
          <Link to="/about" className={buttonClasses("secondary", "lg")}>
            Learn More
          </Link>
        </div>
      </header>

      <section className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
        {CAPABILITIES.map((cap) => (
          <div key={cap.num} className="bg-surface-elevated p-6">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-accent">
                {cap.num}
              </span>
              <Badge variant="neutral">{cap.tag}</Badge>
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-content">
              {cap.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-content-muted">
              {cap.body}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}

export default PartnerLandingPage;
