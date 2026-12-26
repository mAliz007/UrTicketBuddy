import React from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowUpRight, Lock, LogOut, Moon, Sun } from "lucide-react";
import { UserRole } from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { Badge, Button, Logo } from "@/components/ui";
import { cn } from "@/lib/format";

const ORGANIZER_NAV = [
  { to: "/organizer", label: "Dashboard", exact: true, studioOnly: false },
  {
    to: "/organizer/venues/new",
    label: "Venue Builder",
    exact: false,
    studioOnly: true,
  },
  {
    to: "/organizer/events",
    label: "Events",
    exact: false,
    studioOnly: true,
  },
  {
    to: "/organizer/gate-staff",
    label: "Gate Staff",
    exact: false,
    studioOnly: true,
  },
  {
    to: "/gate",
    label: "Gate Scanner",
    exact: false,
    studioOnly: true,
  },
] as const;

export function OrganizerLayout() {
  const { theme, toggleTheme } = useUiStore();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const { pathname } = useLocation();

  const handleSignOut = async () => {
    try {
      await api.post(API_ENDPOINTS.auth.logout, undefined, {
        skipAuthRefresh: true,
      });
    } catch {
      // Clear local session even if server logout fails.
    } finally {
      clearSession();
    }
  };

  const isStudioApproved =
    !user || user.role === UserRole.ORGANIZER || user.role === UserRole.ADMIN;

  const isActive = (to: string, exact: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-content md:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-border-strong bg-surface-elevated p-4 md:sticky md:top-0 md:h-screen md:w-60 md:self-start md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            className="focus-ring flex items-center gap-2 rounded-sm text-content"
          >
            <Logo compact />
            <span className="font-display text-sm font-extrabold tracking-tight">
              Organizer Studio
            </span>
          </Link>
          <Badge variant={isStudioApproved ? "brand" : "neutral"}>
            {isStudioApproved ? "Studio" : "Applicant"}
          </Badge>
        </div>

        <nav
          aria-label="Organizer"
          className="mt-5 flex flex-row gap-1.5 overflow-x-auto md:flex-col"
        >
          {ORGANIZER_NAV.map((item) => {
            const active = isActive(item.to, item.exact);
            const locked = item.studioOnly && !isStudioApproved;
            const navLabel =
              !isStudioApproved && item.to === "/organizer"
                ? "Organizer Application"
                : item.label;

            if (locked) {
              return (
                <span
                  key={item.to}
                  aria-disabled="true"
                  title="Unlocks once your Organizer application is approved by an administrator"
                  className="inline-flex cursor-not-allowed items-center justify-between gap-2 whitespace-nowrap rounded-sm px-3 py-2 text-sm font-medium text-content-muted/60"
                >
                  <span>{item.label}</span>
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </span>
              );
            }

            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "focus-ring whitespace-nowrap rounded-sm px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-content text-surface"
                    : "text-content-muted hover:bg-content/[0.06] hover:text-content",
                )}
              >
                {navLabel}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 space-y-3 border-t border-border pt-4 md:mt-auto">
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="focus-ring inline-flex items-center gap-1 font-mono text-xs uppercase tracking-label text-content-muted hover:text-content"
            >
              <span>Public Site</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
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
          </div>
          {user && (
            <div className="flex items-center justify-between gap-2 rounded border border-border bg-surface px-2.5 py-2">
              <span className="truncate font-mono text-[11px] text-content-muted">
                {user.email}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleSignOut()}
                aria-label="Sign out"
                className="h-7 px-2 text-xs"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            </div>
          )}
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
