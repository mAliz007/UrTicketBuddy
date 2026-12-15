import React, { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { useUiStore } from "@/stores/uiStore";
import { Badge, Button, Logo } from "@/components/ui";
import { cn } from "@/lib/format";

export function AdminLayout() {
  const { theme, toggleTheme } = useUiStore();
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof document === "undefined") return;
    let robotsTag = document.head.querySelector<HTMLMetaElement>(
      'meta[name="robots"]',
    );
    const previousContent = robotsTag?.getAttribute("content") ?? null;
    if (!robotsTag) {
      robotsTag = document.createElement("meta");
      robotsTag.setAttribute("name", "robots");
      document.head.appendChild(robotsTag);
    }
    robotsTag.setAttribute("content", "noindex, nofollow");
    return () => {
      if (!robotsTag) return;
      if (previousContent !== null) {
        robotsTag.setAttribute("content", previousContent);
      } else {
        robotsTag.remove();
      }
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-content md:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-ink-line bg-ink p-4 text-paper md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/admin"
            className="focus-ring flex items-center gap-2 rounded-sm text-paper"
          >
            <Logo compact />
            <span className="font-display text-sm font-extrabold tracking-tight">
              Admin Console
            </span>
          </Link>
          <Badge variant="brand">Admin</Badge>
        </div>

        <nav
          aria-label="Admin"
          className="mt-5 flex flex-row gap-1.5 overflow-x-auto md:flex-col"
        >
          <Link
            to="/admin"
            aria-current={pathname === "/admin" ? "page" : undefined}
            className={cn(
              "focus-ring whitespace-nowrap rounded-sm px-3 py-2 text-sm font-medium transition-colors",
              pathname === "/admin"
                ? "bg-paper text-ink"
                : "text-paper-dim hover:bg-paper/10 hover:text-paper",
            )}
          >
            Overview
          </Link>
          <Link
            to="/"
            className="focus-ring inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-3 py-2 text-sm text-paper-dim hover:bg-paper/10 hover:text-paper"
          >
            <span>Public Site</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </nav>

        <div className="mt-4 flex items-center justify-between border-t border-ink-line pt-4 md:mt-auto">
          <span className="font-mono text-[11px] uppercase tracking-label text-paper-dim">
            Governance
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="w-8 px-0 text-paper hover:bg-paper/10"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
