import React from "react";
import { Link } from "react-router-dom";
import { buttonClasses } from "@/components/ui";

const SECTIONS = [
  {
    num: "01",
    title: "Information We Collect",
    body: "When you register or purchase tickets, we collect your name, email address, optional phone number, order receipts, and seat hold coordinates. Payment card credentials are processed directly by our payment providers (Stripe / Safepay) and are never stored on UrTicketBuddy servers.",
  },
  {
    num: "02",
    title: "Session Security & Cookies",
    body: "Access tokens are kept strictly in browser memory and never written to localStorage. We use one strictly necessary httpOnly refresh cookie to maintain your authenticated session across page reloads and a local preference flag to remember dismissing the cookie notice.",
  },
  {
    num: "03",
    title: "Dynamic QR & Gate Verification",
    body: "Entry QR tokens are derived via HKDF and HMAC-SHA256 over 30-second windows. Raw QR token payloads are verified ephemerally at venue turnstiles and are never logged in plaintext.",
  },
  {
    num: "04",
    title: "Audit Retention & Your Rights",
    body: "Financial ledger entries, order records, and administrative moderation actions are retained in an append-only audit trail for fraud prevention and accounting compliance. You may update your profile details in Account & Orders or request account assistance using the contact details below.",
  },
];

export function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-4xl space-y-10">
      <header className="space-y-3 border-b border-border-strong pb-8">
        <p className="eyebrow">Legal &amp; Data Protection</p>
        <h1 className="display-xl text-4xl text-content sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="font-mono text-xs uppercase tracking-label text-content-muted">
          Effective Date: 07 December 2026
        </p>
      </header>

      <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border">
        {SECTIONS.map((sec) => (
          <section key={sec.num} className="bg-surface-elevated p-6">
            <p className="font-mono text-xs font-bold tracking-label text-accent">
              {sec.num}
            </p>
            <h2 className="mt-1.5 font-display text-lg font-extrabold text-content">
              {sec.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-content-muted">
              {sec.body}
            </p>
          </section>
        ))}
      </div>

      <section className="rounded-md border border-border-strong bg-surface-elevated p-6">
        <p className="label-mono">Data Controller &amp; Registered Office</p>
        <h2 className="mt-1.5 font-display text-lg font-extrabold text-content">
          UrTicketBuddy Box Office Operations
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
        <Link to="/terms" className={buttonClasses("secondary", "md")}>
          Terms &amp; Conditions
        </Link>
        <Link to="/" className={buttonClasses("primary", "md")}>
          Back to Box Office
        </Link>
      </div>
    </article>
  );
}

export default PrivacyPolicyPage;
