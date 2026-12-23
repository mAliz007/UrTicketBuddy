import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { RegisterRequestSchema } from "@urticketbuddy/contracts";
import { Button, Input, buttonClasses } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { GoogleIcon } from "./GoogleIcon";

interface LocationState {
  from?: { pathname?: string };
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as LocationState | null)?.from?.pathname ?? "/";

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    firstName?: string;
    lastName?: string;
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

    // Strictly no role field: all self-registered users are CUSTOMER (UTB-29).
    const parsed = RegisterRequestSchema.safeParse({
      firstName,
      lastName,
      email,
      password,
    });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        firstName: flattened.firstName?.[0],
        lastName: flattened.lastName?.[0],
        email: flattened.email?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      await register(parsed.data);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError("Unable to create account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ticket-lift mx-auto my-8 max-w-[440px]">
      <section className="overflow-hidden rounded-md border border-border-strong bg-surface-elevated">
        <div className="bg-ink px-6 py-5 text-paper">
          <p className="font-mono text-[11px] uppercase tracking-label text-brand-400">
            New Account
          </p>
          <h1 className="heading-xl mt-1.5 text-2xl text-paper">
            Create account
          </h1>
          <p className="mt-1 text-xs text-paper-dim">
            Register as a customer to browse events and book seats.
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="First name"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                error={fieldErrors.firstName}
              />
              <Input
                label="Last name"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                error={fieldErrors.lastName}
              />
            </div>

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
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              hint="Minimum 8 characters."
            />

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              Create account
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
            Already have an account?{" "}
            <Link
              to="/login"
              state={location.state}
              className="link-draw font-semibold text-accent"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default RegisterPage;
