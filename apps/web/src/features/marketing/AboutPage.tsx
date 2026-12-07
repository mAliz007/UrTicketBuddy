import React from "react";
import { Link } from "react-router-dom";
import { buttonClasses } from "@/components/ui";

const PILLARS = [
  {
    num: "01",
    title: "Parametric Venue Builder",
    body: "Organizers design grids, curved arcs, table clusters, and obstructions on a 60 FPS Konva canvas powered by pure layout math.",
  },
  {
    num: "02",
    title: "Atomic Seat Holds",
    body: "Seat selections are locked in Redis for 10 minutes using Lua scripts and broadcast live over Socket.io before touching Postgres.",
  },
  {
    num: "03",
    title: "Time-Decaying QR",
    body: "Every ticket generates a fresh HMAC-SHA256 payload every 30 seconds using HKDF-derived keys so screenshots fail at the gate.",
  },
  {
    num: "04",
    title: "Fair 110% Resale",
    body: "Listings are strictly capped at 110% of face value, and old QR seeds are immediately invalidated when a transfer settles.",
  },
];

export function AboutPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-10">
      <header className="space-y-4 border-b border-border-strong pb-8">
        <p className="eyebrow">Platform Architecture</p>
        <h1 className="display-xl text-4xl text-content sm:text-5xl">
          About UrTicketBuddy
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-content-muted">
          UrTicketBuddy is a high-concurrency event ticketing platform
          engineered for fairness, sub-second seat visibility, and anti-scalping
          protection.
        </p>
      </header>

      <section className="space-y-5">
        <h2 className="heading-xl text-2xl text-content">
          How our architecture protects fans &amp; organizers
        </h2>

        <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2">
          {PILLARS.map((item) => (
            <div key={item.num} className="bg-surface-elevated p-6">
              <p className="font-mono text-xs font-bold tracking-label text-accent">
                {item.num}
              </p>
              <h3 className="mt-2 text-base font-extrabold text-content">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-content-muted">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-border-strong bg-surface-elevated p-6">
        <p className="label-mono">Registered Office &amp; Box Office Desk</p>
        <h2 className="mt-1.5 font-display text-lg font-extrabold text-content">
          Contact UrTicketBuddy
        </h2>
        <address className="mt-2 not-italic text-sm leading-relaxed text-content-muted">
          Flat 4408, 4th Floor, Fortune Residency, Street 26, Sector E-11/4,
          Islamabad, Pakistan
          <br />
          Phone:{" "}
          <a
            href="tel:+923369665660"
            className="link-draw font-mono font-semibold text-content"
          >
            +92 336 9665660
          </a>
        </address>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link to="/events" className={buttonClasses("primary", "md")}>
          Explore Events
        </Link>
        <Link to="/faq" className={buttonClasses("secondary", "md")}>
          Read FAQ
        </Link>
        <Link to="/privacy" className={buttonClasses("ghost", "md")}>
          Privacy Policy
        </Link>
        <Link to="/terms" className={buttonClasses("ghost", "md")}>
          Terms &amp; Conditions
        </Link>
      </div>
    </article>
  );
}

export default AboutPage;
