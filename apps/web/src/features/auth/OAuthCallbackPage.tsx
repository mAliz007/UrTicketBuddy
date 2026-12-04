import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Spinner } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export function OAuthCallbackPage() {
  const { refreshSession } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      if (!refreshSession) {
        if (active) setError("Session handler unavailable.");
        return;
      }
      const ok = await refreshSession();
      if (!active) return;
      if (ok) {
        navigate("/", { replace: true });
      } else {
        setError("Google sign-in could not be completed. Please try again.");
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [refreshSession, navigate]);

  if (error) {
    return (
      <section
        role="alert"
        className="mx-auto my-16 max-w-md rounded-2xl border border-red-500/40 bg-surface-elevated p-8 text-center"
      >
        <h1 className="text-xl font-bold text-content">OAuth sign-in failed</h1>
        <p className="mt-2 text-sm text-content-muted">{error}</p>
        <Link
          to="/login"
          className="focus-ring mt-6 inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Back to sign in
        </Link>
      </section>
    );
  }

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
      <Spinner size="lg" label="Completing Google sign-in" />
      <p className="text-sm text-content-muted">Completing Google sign-in...</p>
    </div>
  );
}

export default OAuthCallbackPage;
