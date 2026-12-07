import React, { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { Menu, Moon, Sun, Ticket, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useUiStore } from "@/stores/uiStore";
import { Button } from "@/components/ui";

export function PublicLayout() {
  const { theme, toggleTheme } = useUiStore();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

          <nav
            aria-label="Primary"
            className="hidden items-center gap-4 text-sm md:flex"
          >
            <Link
              to="/events"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Events
            </Link>
            <Link
              to="/search"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Search
            </Link>
            <Link
              to="/about"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              About
            </Link>
            <Link
              to="/faq"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              FAQ
            </Link>
            <Link
              to="/partners"
              className="focus-ring rounded px-2 py-1 hover:text-brand-500"
            >
              Partners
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
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="focus-ring rounded-lg p-2 text-content-muted hover:bg-surface-muted md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile"
            className="flex flex-col gap-2 border-t border-border bg-surface-elevated px-4 py-3 text-sm md:hidden"
          >
            <Link
              to="/events"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-ring rounded px-2 py-1.5"
            >
              Events
            </Link>
            <Link
              to="/search"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-ring rounded px-2 py-1.5"
            >
              Search
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-ring rounded px-2 py-1.5"
            >
              About
            </Link>
            <Link
              to="/faq"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-ring rounded px-2 py-1.5"
            >
              FAQ
            </Link>
            <Link
              to="/partners"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-ring rounded px-2 py-1.5"
            >
              Partners
            </Link>
            <Link
              to="/wallet"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-ring rounded px-2 py-1.5"
            >
              Wallet
            </Link>
            <Link
              to="/organizer"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-ring rounded px-2 py-1.5"
            >
              Organizer
            </Link>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-surface-elevated py-6 text-xs text-content-muted">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <p>UrTicketBuddy &copy; {new Date().getFullYear()}</p>
          <div className="flex items-center gap-4">
            <Link to="/about" className="hover:text-content">
              About
            </Link>
            <Link to="/faq" className="hover:text-content">
              FAQ
            </Link>
            <Link to="/partners" className="hover:text-content">
              Venue Partners
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
