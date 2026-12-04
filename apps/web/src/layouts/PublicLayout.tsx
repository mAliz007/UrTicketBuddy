import React from "react";
import { Link, Outlet } from "react-router-dom";
import { Moon, Sun, Ticket } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useUiStore } from "@/stores/uiStore";
import { Button } from "@/components/ui";

export function PublicLayout() {
  const { theme, toggleTheme } = useUiStore();
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-surface text-content">
      <header className="border-b border-border bg-surface-elevated">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="focus-ring flex items-center gap-2 rounded-lg text-lg font-bold text-content"
          >
            <Ticket className="h-5 w-5 text-brand-500" aria-hidden="true" />
            <span>UrTicketBuddy</span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-3 text-sm">
            <Link
              to="/events"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Events
            </Link>
            <Link
              to="/wallet"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Wallet
            </Link>
            <Link
              to="/organizer"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Organizer
            </Link>
            <Link
              to="/gate"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Gate
            </Link>
            <Link
              to="/admin"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Admin
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            {isAuthenticated && user ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void logout()}
              >
                Sign out ({user.role})
              </Button>
            ) : (
              <Link
                to="/login"
                className="focus-ring rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface-elevated py-6 text-center text-xs text-content-muted">
        UrTicketBuddy &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
