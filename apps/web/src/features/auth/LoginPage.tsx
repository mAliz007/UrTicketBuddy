import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ErrorCode, LoginRequestSchema } from "@urticketbuddy/contracts";
import { Button, Input } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";

interface LocationState {
  from?: { pathname?: string };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as LocationState | null)?.from?.pathname ?? "/";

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
      navigate(redirectTo, { replace: true });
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
    <section className="mx-auto my-8 max-w-md rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-content">Sign in</h1>
      <p className="mt-1 text-sm text-content-muted">
        Access your tickets, orders, and organizer tools.
      </p>

      {formError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-500"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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

        <Button type="submit" loading={submitting} className="w-full">
          Sign in
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs uppercase text-content-muted">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <a
        href={googleAuthUrl}
        className="focus-ring flex h-10 w-full items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-content hover:bg-surface-muted"
      >
        Continue with Google
      </a>

      <p className="mt-6 text-center text-sm text-content-muted">
        New to UrTicketBuddy?{" "}
        <Link
          to="/register"
          className="font-medium text-brand-500 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </section>
  );
}

export default LoginPage;
