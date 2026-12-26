import React from "react";
import { Link, Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import { UserRole } from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { useAuthStore } from "@/stores/authStore";
import { Button, Logo } from "@/components/ui";

export function GateLayout() {
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);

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

  return (
    <div className="flex min-h-screen flex-col bg-surface text-content">
      <header className="border-b border-ink-line bg-ink px-4 py-3 text-paper">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <Link
            to="/gate"
            className="focus-ring flex items-center gap-2.5 rounded-sm text-paper"
          >
            <Logo compact />
            <span className="font-mono text-xs font-bold uppercase tracking-label">
              Gate Scanner
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-label text-paper-dim">
              <span
                aria-hidden="true"
                className="h-2 w-2 animate-blink rounded-full bg-emerald-400"
              />
              Live
            </span>
            {user && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleSignOut()}
                aria-label="Sign out"
                className="h-7 px-2 text-xs"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            )}
            <Link
              to={
                user?.role === UserRole.ORGANIZER
                  ? "/organizer"
                  : user?.role === UserRole.ADMIN
                    ? "/admin"
                    : "/"
              }
              className="focus-ring rounded border border-ink-line px-2.5 py-1 font-mono text-xs uppercase tracking-label text-paper-dim hover:border-paper hover:text-paper"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
