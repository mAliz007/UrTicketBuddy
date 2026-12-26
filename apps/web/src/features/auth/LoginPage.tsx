import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ErrorCode,
  LoginRequestSchema,
  UserRole,
} from "@urticketbuddy/contracts";
import { Button, Input, buttonClasses } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAuthStore } from "@/stores/authStore";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { GoogleIcon } from "./GoogleIcon";

interface LocationState {
  from?: { pathname?: string };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as LocationState | null)?.from?.pathname;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const googleAuthUrl = `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${API_ENDPOINTS.auth.google}`;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = LoginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      const signedInRole = useAuthStore.getState().user?.role;
      const target =
        signedInRole === UserRole.ADMIN
          ? "/admin"
          : signedInRole === UserRole.ORGANIZER
            ? "/organizer"
            : signedInRole === UserRole.GATE_STAFF
              ? "/gate"
              : (fromPath ?? "/");
      navigate(target, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429 || err.code === ErrorCode.TOO_MANY_REQUESTS) {
          setFormError(
            "Too many login attempts. Please wait 60 seconds before trying again.",
          );
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError("Unable to sign in. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ticket-lift mx-auto my-8 max-w-[420px]">
      <section className="overflow-hidden rounded-md border border-border-strong bg-surface-elevated">
        <div className="bg-ink px-6 py-5 text-paper">
          <p className="font-mono text-[11px] uppercase tracking-label text-brand-400">
            Box Office Access
          </p>
          <h1 className="heading-xl mt-1.5 text-2xl text-paper">Sign in</h1>
          <p className="mt-1 text-xs text-paper-dim">
            Access your tickets, orders, and organizer tools.
          </p>
        </div>

        <div className="p-6">
          {formError && (
            <div
              role="alert"
              className="mb-5 rounded border border-l-4 border-border border-l-red-500 bg-red-500/10 p-3 text-sm font-medium text-red-600 dark:text-red-400"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              placeholder="you@example.com"
            />

            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              placeholder="••••••••"
            />

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              Sign in
            </Button>
          </form>

          {env.VITE_GOOGLE_OAUTH_ENABLED && (
            <>
              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="font-mono text-[11px] uppercase tracking-label text-content-muted">
                  or
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <a
                href={googleAuthUrl}
                className={buttonClasses(
                  "secondary",
                  "lg",
                  "w-full border-border bg-surface hover:border-content hover:bg-surface-muted hover:text-content",
                )}
              >
                <GoogleIcon />
                <span>Continue with Google</span>
              </a>
            </>
          )}

          <p className="mt-6 text-center text-sm text-content-muted">
            New to UrTicketBuddy?{" "}
            <Link
              to="/register"
              state={location.state}
              className="link-draw font-semibold text-accent"
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default LoginPage;
