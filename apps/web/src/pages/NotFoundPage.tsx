import React from "react";
import { Link } from "react-router-dom";
import { Badge, buttonClasses } from "@/components/ui";

export function NotFoundPage() {
  return (
    <div className="ticket-lift mx-auto my-16 max-w-md">
      <section
        className="ticket-notch-y overflow-hidden rounded-md border border-border-strong bg-surface-elevated"
        style={{ "--notch-y": "58%" } as React.CSSProperties}
      >
        <div className="bg-ink px-6 py-4 text-paper">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-label text-paper-dim">
              Box Office Error
            </span>
            <Badge variant="brand">404</Badge>
          </div>
          <h1 className="heading-xl mt-2 text-2xl text-paper">
            Page not found
          </h1>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-content-muted">
            The page you requested does not exist or has moved.
          </p>
        </div>
        <div className="perforation-x mx-6" />
        <div className="px-6 py-5">
          <Link to="/" className={buttonClasses("primary", "md", "w-full")}>
            Back to home
          </Link>
        </div>
      </section>
    </div>
  );
}

export default NotFoundPage;
