import React from "react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="mx-auto my-16 max-w-md rounded-2xl border border-border bg-surface-elevated p-8 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-500">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-content">Page not found</h1>
      <p className="mt-2 text-sm text-content-muted">
        The page you requested does not exist or has moved.
      </p>
      <Link
        to="/"
        className="focus-ring mt-6 inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        Back to home
      </Link>
    </section>
  );
}

export default NotFoundPage;
