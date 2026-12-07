import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { LogOut, Moon, Sun } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useUiStore } from "@/stores/uiStore";
import { Button, Logo, buttonClasses } from "@/components/ui";

const CUSTOMER_NAV = [
  { to: "/events", label: "Events" },
  { to: "/wallet", label: "Wallet" },
  { to: "/resale", label: "Resale" },
  { to: "/account", label: "Account" },
] as const;

export function CustomerLayout() {
  const { theme, toggleTheme } = useUiStore();
  const { user, isAuthenticated, logout } = useAuth();
  const { pathname } = useLocation();

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim() ||
      user.email.split("@")[0] ||
      "Account"
    : "";
  const initials = user
    ? (
        `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}` ||
        user.email[0] ||
        "U"
      ).toUpperCase()
    : "";

  return (
    <div className="flex min-h-screen flex-col bg-surface text-content">
      <header className="sticky top-0 z-40 border-b border-border-strong bg-surface/95 backdrop-blur-[2px]">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="UrTicketBuddy home"
            className="focus-ring rounded-sm text-content"
          >
            <Logo />
          </Link>

          <nav
            aria-label="Customer"
            className="flex items-center gap-4 text-sm font-medium sm:gap-6"
          >
            {CUSTOMER_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={pathname === item.to ? "page" : undefined}
                className="focus-ring link-draw rounded-sm py-1 text-content"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="w-8 px-0"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            {isAuthenticated && user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to="/account"
                  aria-label={`Account profile for ${displayName}`}
                  className="focus-ring inline-flex h-8 max-w-[160px] items-center gap-2 rounded border border-border bg-surface-elevated px-2 text-[13px] font-semibold text-content transition-colors hover:border-content"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-sm bg-accent-fill font-mono text-[10px] font-bold text-accent-ink"
                  >
                    {initials}
                  </span>
                  <span className="truncate">{displayName}</span>
                </Link>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void logout()}
                  aria-label="Sign out"
                  className="px-2 sm:px-3"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </div>
            ) : (
              <Link to="/login" className={buttonClasses("secondary", "sm")}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
