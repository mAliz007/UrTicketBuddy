import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserRole } from "@urticketbuddy/contracts";
import { Badge, Spinner, buttonClasses } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useAuthStore } from "@/stores/authStore";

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
        const role = useAuthStore.getState().user?.role;
        const target =
          role === UserRole.ADMIN
            ? "/admin"
            : role === UserRole.ORGANIZER
              ? "/organizer"
              : role === UserRole.GATE_STAFF
                ? "/gate"
                : "/";
        navigate(target, { replace: true });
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
      <div className="ticket-lift mx-auto my-16 max-w-md">
        <section
          role="alert"
          className="overflow-hidden rounded-md border border-border-strong bg-surface-elevated"
        >
          <div className="bg-ink px-6 py-4 text-paper">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-label text-red-400">
                OAuth Error
              </span>
              <Badge variant="danger">Failed</Badge>
            </div>
            <h1 className="heading-xl mt-2 text-xl text-paper">
              OAuth sign-in failed
            </h1>
          </div>
          <div className="space-y-5 p-6">
            <p className="text-sm text-content-muted">{error}</p>
            <Link
              to="/login"
              className={buttonClasses("primary", "md", "w-full")}
            >
              Back to sign in
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
      <Spinner size="lg" label="Completing Google sign-in" />
      <p className="font-mono text-xs uppercase tracking-label text-content-muted">
        Completing Google sign-in...
      </p>
    </div>
  );
}

export default OAuthCallbackPage;
