import { create } from "zustand";
import type { AuthUser } from "@urticketbuddy/contracts";

export interface AuthStoreState {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  setSession: (user: AuthUser, accessToken: string) => void;
  setAccessToken: (accessToken: string | null) => void;
  clearSession: () => void;
  setLoading: (isLoading: boolean) => void;
}

/**
 * In-memory authentication store.
 * Access tokens are NEVER persisted to localStorage or sessionStorage.
 */
export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: true,
  setSession: (user, accessToken) =>
    set({ user, accessToken, isLoading: false }),
  setAccessToken: (accessToken) => set({ accessToken }),
  clearSession: () => set({ user: null, accessToken: null, isLoading: false }),
  setLoading: (isLoading) => set({ isLoading }),
}));
