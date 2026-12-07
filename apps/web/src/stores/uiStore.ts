import { create } from "zustand";

export type ThemeMode = "light" | "dark";

export interface UiStoreState {
  theme: ThemeMode;
  sidebarOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
}

function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

/**
 * Documented example Zustand store for client-only UI state.
 * Server state belongs in TanStack Query; auth tokens stay in memory inside auth.ts.
 */
export const useUiStore = create<UiStoreState>((set) => ({
  theme: "light",
  sidebarOpen: false,
  setTheme: (theme) => {
    applyThemeToDocument(theme);
    set({ theme });
  },
  toggleTheme: () =>
    set((state) => {
      const nextTheme: ThemeMode = state.theme === "dark" ? "light" : "dark";
      applyThemeToDocument(nextTheme);
      return { theme: nextTheme };
    }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}));
