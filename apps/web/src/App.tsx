import React, { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import type { AuthUser } from "@urticketbuddy/contracts";
import { ErrorBoundary, ToastProvider } from "@/components/ui";
import { AuthProvider } from "@/lib/auth";
import { queryClient } from "@/lib/query";
import { AppRoutes } from "@/routes";
import { useUiStore } from "@/stores/uiStore";

export interface AppProvidersProps {
  children: React.ReactNode;
  initialUser?: AuthUser | null;
}

export function AppProviders({ children, initialUser }: AppProvidersProps) {
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider initialUser={initialUser}>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  );
}

export default App;
