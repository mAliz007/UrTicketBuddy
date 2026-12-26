import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import {
  UserRole,
  type AuthResponse,
  type AuthUser,
  type LoginRequest,
  type RegisterRequest,
} from "@urticketbuddy/contracts";
import { api, configureApiClient } from "./api";
import { API_ENDPOINTS } from "./endpoints";
import { useAuthStore } from "@/stores/authStore";

/**
 * Stable authentication contract for apps/web.
 */
export interface UseAuthResult {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: LoginRequest) => Promise<void>;
  register: (input: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
  refreshSession?: () => Promise<boolean>;
}

const AuthContext = createContext<UseAuthResult | null>(null);

let inFlightRefreshPromise: Promise<boolean> | null = null;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export interface AuthProviderProps {
  children: React.ReactNode;
  /**
   * Optional initial user for unit tests; when provided, skips silent refresh on mount.
   */
  initialUser?: AuthUser | null;
  initialAccessToken?: string | null;
}

export function AuthProvider({
  children,
  initialUser,
  initialAccessToken = null,
}: AuthProviderProps) {
  const initializedRef = useRef(false);

  if (!initializedRef.current && initialUser !== undefined) {
    initializedRef.current = true;
    useAuthStore.setState({
      user: initialUser,
      accessToken: initialUser ? (initialAccessToken ?? "test-token") : null,
      isLoading: false,
    });
  }

  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const isLoading = useAuthStore((s) => s.isLoading);
  const setSession = useAuthStore((s) => s.setSession);
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const setLoading = useAuthStore((s) => s.setLoading);

  useEffect(() => {
    configureApiClient({
      getAccessToken: () => useAuthStore.getState().accessToken,
      setAccessToken: (token) => setAccessToken(token),
      getCsrfHeaders: (): Record<string, string> => {
        const xsrf = readCookie("XSRF-TOKEN");
        if (xsrf) {
          return { "X-XSRF-TOKEN": xsrf };
        }
        return {};
      },
      onUnauthorized: () => {
        clearSession();
      },
    });
  }, [clearSession, setAccessToken]);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (inFlightRefreshPromise) {
      return inFlightRefreshPromise;
    }

    const run = (async (): Promise<boolean> => {
      try {
        const response = await api.post<AuthResponse>(
          API_ENDPOINTS.auth.refresh,
          undefined,
          { skipAuthRefresh: true },
        );
        if (response?.user && response?.accessToken) {
          setSession(response.user, response.accessToken);
          return true;
        }
        const me = await api.get<{ user: AuthUser }>(API_ENDPOINTS.auth.me, {
          skipAuthRefresh: true,
        });
        if (me?.user) {
          setSession(me.user, useAuthStore.getState().accessToken ?? "");
          return true;
        }
        clearSession();
        return false;
      } catch {
        clearSession();
        return false;
      } finally {
        inFlightRefreshPromise = null;
      }
    })();

    inFlightRefreshPromise = run;
    return run;
  }, [clearSession, setSession]);

  useEffect(() => {
    if (initialUser !== undefined) {
      return;
    }

    setLoading(true);
    void refreshSession();
  }, [initialUser, refreshSession, setLoading]);

  const login = useCallback(
    async (input: LoginRequest) => {
      const res = await api.post<AuthResponse>(
        API_ENDPOINTS.auth.login,
        input,
        {
          skipAuthRefresh: true,
        },
      );
      setSession(res.user, res.accessToken);
    },
    [setSession],
  );

  const register = useCallback(
    async (input: RegisterRequest) => {
      const res = await api.post<AuthResponse>(
        API_ENDPOINTS.auth.register,
        input,
        { skipAuthRefresh: true },
      );
      setSession(res.user, res.accessToken);
    },
    [setSession],
  );

  const logout = useCallback(async () => {
    try {
      await api.post(API_ENDPOINTS.auth.logout, undefined, {
        skipAuthRefresh: true,
      });
    } catch {
      // Clear local session even if server logout fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const hasRole = useCallback(
    (...roles: UserRole[]) => {
      if (!user) return false;
      return roles.includes(user.role as UserRole);
    },
    [user],
  );

  return React.createElement(
    AuthContext.Provider,
    {
      value: {
        user,
        accessToken,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        register,
        logout,
        hasRole,
        refreshSession,
      },
    },
    children,
  );
}

export function useAuth(): UseAuthResult {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
