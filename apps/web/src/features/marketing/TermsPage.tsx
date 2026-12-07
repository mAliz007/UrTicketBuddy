import React from "react";
import { Link } from "react-router-dom";
import { buttonClasses } from "@/components/ui";

const CLAUSES = [
  {
    num: "01",
    title: "Atomic 10-Minute Seat Holds",
    body: "Selecting an available seat places an exclusive 10-minute hold tied to your account. If payment is not completed before the countdown reaches 00:00, the hold expires automatically and the seat returns to public inventory.",
  },
  {
    num: "02",
    title: "Pricing, Idempotency & Order Finality",
    body: "All ticket prices are displayed upfront before payment. Orders submitted with an Idempotency-Key are protected against duplicate charges on network retries. Completed ticket sales are final unless an event is cancelled by the organizer.",
  },
  {
    num: "03",
    title: "Dynamic 30-Second QR Admission",
    body: "Admission requires presenting the live rotating QR pass inside your UrTicketBuddy Ticket Wallet. Static screenshots, recordings, or printed copies of expired 30-second windows will be rejected automatically by turnstile scanners.",
  },
  {
    num: "04",
    title: "110% Capped Fan-to-Fan Resale",
    body: "Eligible ISSUED tickets may be listed on the official UrTicketBuddy Resale Marketplace at no more than 110% of original face value. Upon resale settlement, the seller's cryptographic ticket seed is permanently rotated and a fresh pass is issued to the buyer.",
  },
  {
    num: "05",
    title: "Organizer Publishing & Venue Lock",
    body: "Organizers must hold an admin-approved tenant account. Publishing an event permanently locks its venue seating structure (409 STRUCTURE_LOCKED) to protect seat coordinates promised to ticket holders.",
  },
];

export function TermsPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-10">
      <header className="space-y-3 border-b border-border-strong pb-8">
        <p className="eyebrow">Box Office Conditions of Sale</p>
        <h1 className="display-xl text-4xl text-content sm:text-5xl">
          Terms and Conditions
        </h1>
        <p className="font-mono text-xs uppercase tracking-label text-content-muted">
          Last Updated: 07 December 2026
        </p>
      </header>

      <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border">
        {CLAUSES.map((clause) => (
          <section key={clause.num} className="bg-surface-elevated p-6">
            <p className="font-mono text-xs font-bold tracking-label text-accent">
              {clause.num}
            </p>
            <h2 className="mt-1.5 font-display text-lg font-extrabold text-content">
              {clause.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-content-muted">
              {clause.body}
            </p>
          </section>
        ))}
      </div>

      <section className="rounded-md border border-border-strong bg-surface-elevated p-6">
        <p className="label-mono">Governing Law &amp; Contact</p>
        <p className="mt-2 text-sm leading-relaxed text-content-muted">
          These Terms are governed by the laws of Pakistan. For ticketing
          disputes, venue inquiries, or regulatory notices, contact our
          Islamabad office at{" "}
          <strong className="text-content">
            Flat 4408, 4th Floor, Fortune Residency, Street 26, Sector E-11/4,
            Islamabad
          </strong>{" "}
          or call{" "}
          <a
            href="tel:+923369665660"
            className="link-draw font-mono font-semibold text-content"
          >
            +92 336 9665660
          </a>
          .
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link to="/privacy" className={buttonClasses("secondary", "md")}>
          Privacy Policy
        </Link>
        <Link to="/events" className={buttonClasses("primary", "md")}>
          Browse Events
        </Link>
      </div>
    </article>
  );
}

export default TermsPage;
