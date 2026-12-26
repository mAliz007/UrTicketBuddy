import React, { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  LogOut,
  Menu,
  Moon,
  QrCode,
  ShieldCheck,
  Sun,
  Ticket,
  X,
} from "lucide-react";
import { UserRole } from "@urticketbuddy/contracts";
import { useAuth } from "@/lib/auth";
import { useUiStore } from "@/stores/uiStore";
import { Button, CookieBanner, Logo, buttonClasses } from "@/components/ui";

const PRIMARY_NAV = [
  { to: "/events", label: "Events" },
  { to: "/search", label: "Search" },
  { to: "/resale", label: "Resale" },
  { to: "/about", label: "About" },
  { to: "/faq", label: "FAQ" },
  { to: "/partners", label: "Partners" },
  { to: "/organizer", label: "Organizer" },
] as const;

export function PublicLayout() {
  const { theme, toggleTheme } = useUiStore();
  const { user, isAuthenticated, logout } = useAuth();
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (to: string) =>
    pathname === to || (to !== "/" && pathname.startsWith(`${to}/`));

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
    <div className="flex min-h-screen flex-col overflow-x-clip bg-surface text-content">
      {/* Top Box Office live telemetry strip */}
      <div className="bg-ink text-paper">
        <div className="mx-auto flex h-8 max-w-[1320px] items-center gap-3 px-4 sm:px-6">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 animate-blink rounded-full bg-accent-fill"
          />
          <p className="truncate font-mono text-[11px] tracking-wide text-paper">
            LIVE BOX OFFICE · 10-min seat hold · 30s dynamic QR · 110% resale
            cap
          </p>
          <span className="ml-auto hidden font-mono text-[11px] text-paper-dim md:inline">
            No bots · No surprise fees
          </span>
        </div>
      </div>

      {/* Main paper header */}
      <header className="sticky top-0 z-40 border-b border-border-strong bg-surface/95 backdrop-blur-[2px]">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-6 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="UrTicketBuddy home"
            className="focus-ring rounded-sm text-content"
          >
            <Logo />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-5 text-sm font-medium md:flex"
          >
            {PRIMARY_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive(item.to) ? "page" : undefined}
                className="focus-ring link-draw rounded-sm py-1 text-content"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {user?.role === UserRole.ADMIN ? (
              <Link
                to="/admin"
                className={buttonClasses(
                  "ghost",
                  "sm",
                  "hidden sm:inline-flex",
                )}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Admin Console</span>
              </Link>
            ) : user?.role === UserRole.ORGANIZER ? (
              <>
                <Link
                  to="/organizer"
                  className={buttonClasses(
                    "ghost",
                    "sm",
                    "hidden sm:inline-flex",
                  )}
                >
                  <span>Dashboard</span>
                </Link>
                <Link
                  to="/gate"
                  className={buttonClasses(
                    "ghost",
                    "sm",
                    "hidden sm:inline-flex",
                  )}
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  <span>Gate Scanner</span>
                </Link>
              </>
            ) : user?.role === UserRole.GATE_STAFF ? (
              <Link
                to="/gate"
                className={buttonClasses(
                  "ghost",
                  "sm",
                  "hidden sm:inline-flex",
                )}
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span>Gate Scanner</span>
              </Link>
            ) : (
              <Link
                to="/wallet"
                className={buttonClasses(
                  "ghost",
                  "sm",
                  "hidden sm:inline-flex",
                )}
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>Wallet</span>
              </Link>
            )}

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

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded border border-border text-content hover:bg-content/[0.08] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile"
            className="flex flex-col divide-y divide-border border-t border-border-strong bg-surface-elevated px-4 py-2 text-sm md:hidden"
          >
            {[
              ...PRIMARY_NAV,
              ...(user?.role === UserRole.ADMIN
                ? [{ to: "/admin", label: "Admin Console" }]
                : user?.role === UserRole.ORGANIZER
                  ? [{ to: "/gate", label: "Gate Scanner" }]
                  : [{ to: "/wallet", label: "Wallet" }]),
              { to: "/account", label: "Account & Profile" },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="focus-ring py-2.5 font-medium text-content hover:text-accent"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-10 sm:px-6">
        <Outlet />
      </main>

      {/* Monumental Box Office ink footer */}
      <footer className="mt-16 overflow-hidden bg-ink text-paper">
        <div className="mx-auto max-w-[1320px] px-4 pt-14 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-2">
              <Logo className="text-paper" />
              <p className="max-w-sm text-sm leading-relaxed text-paper-dim">
                Fair tickets, real seats. Atomic 10-minute seat holds, rotating
                30-second QR entry passes, and 110% price-capped fan resale.
              </p>
              <address className="not-italic font-mono text-xs leading-relaxed text-paper-dim">
                Flat 4408, 4th Floor, Fortune Residency, Street 26,
                <br />
                Sector E-11/4, Islamabad, Pakistan
                <br />
                <a
                  href="tel:+923369665660"
                  className="link-draw text-paper hover:text-brand-400"
                >
                  +92 336 9665660
                </a>
              </address>
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-label text-paper-dim">
                Fans
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/events" className="link-draw">
                    Browse Events
                  </Link>
                </li>
                <li>
                  <Link to="/search" className="link-draw">
                    Search
                  </Link>
                </li>
                <li>
                  <Link to="/resale" className="link-draw">
                    Resale Marketplace
                  </Link>
                </li>
                <li>
                  <Link to="/wallet" className="link-draw">
                    Ticket Wallet
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-label text-paper-dim">
                Organizers
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/partners" className="link-draw">
                    Venue Partners
                  </Link>
                </li>
                <li>
                  <Link to="/organizer" className="link-draw">
                    Organizer Studio
                  </Link>
                </li>
                <li>
                  <Link to="/organizer/venues/new" className="link-draw">
                    Venue Builder
                  </Link>
                </li>
                <li>
                  <Link to="/gate" className="link-draw">
                    Gate Scanner
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-label text-paper-dim">
                Company
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/about" className="link-draw">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="link-draw">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link to="/account" className="link-draw">
                    Account &amp; Orders
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="link-draw">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="link-draw">
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <p
          aria-hidden="true"
          className="display-xl mt-12 select-none whitespace-nowrap text-center leading-[0.78] text-paper"
          style={{ fontSize: "clamp(52px, 13.5vw, 188px)" }}
        >
          UrTicket<span className="text-accent-fill">Buddy</span>
        </p>

        <div className="border-t border-ink-line">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-xs text-paper-dim sm:px-6">
            <span>UrTicketBuddy &copy; {new Date().getFullYear()}</span>
            <span>All prices shown upfront · 110% resale cap enforced</span>
          </div>
        </div>
      </footer>

      <CookieBanner />
    </div>
  );
}
