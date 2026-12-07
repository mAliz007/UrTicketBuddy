import React, { createContext, useCallback, useContext, useState } from "react";
import {
  UserRole,
  type AuthUser,
  type LoginRequest,
  type RegisterRequest,
} from "@urticketbuddy/contracts";

/**
 * Stable authentication contract for apps/web.
 *
 * IMPORTANT: Step 2 (UTB-3 web auth) replaces the mock implementation behind
 * AuthProvider without changing this exported interface.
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
  /**
   * Available in the Step 1 mock provider to preview role-gated routes.
   */
  setMockRole?: (role: UserRole | null) => void;
}

const AuthContext = createContext<UseAuthResult | null>(null);

const MOCK_USERS: Record<UserRole, AuthUser> = {
  [UserRole.CUSTOMER]: {
    id: "00000000-0000-4000-8000-000000000001",
    email: "customer@urticketbuddy.local",
    firstName: "Demo",
    lastName: "Customer",
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  [UserRole.ATTENDEE]: {
    id: "00000000-0000-4000-8000-000000000005",
    email: "attendee@urticketbuddy.local",
    firstName: "Demo",
    lastName: "Attendee",
    role: UserRole.ATTENDEE,
    organizerTenantId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  [UserRole.ORGANIZER]: {
    id: "00000000-0000-4000-8000-000000000002",
    email: "organizer@urticketbuddy.local",
    firstName: "Demo",
    lastName: "Organizer",
    role: UserRole.ORGANIZER,
    organizerTenantId: "00000000-0000-4000-8000-000000000099",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  [UserRole.GATE_STAFF]: {
    id: "00000000-0000-4000-8000-000000000003",
    email: "gate@urticketbuddy.local",
    firstName: "Demo",
    lastName: "GateStaff",
    role: UserRole.GATE_STAFF,
    organizerTenantId: "00000000-0000-4000-8000-000000000099",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  [UserRole.ADMIN]: {
    id: "00000000-0000-4000-8000-000000000004",
    email: "admin@urticketbuddy.local",
    firstName: "Demo",
    lastName: "Admin",
    role: UserRole.ADMIN,
    organizerTenantId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
  },
};

export interface AuthProviderProps {
  children: React.ReactNode;
  initialRole?: UserRole | null;
}

export function AuthProvider({
  children,
  initialRole = UserRole.CUSTOMER,
}: AuthProviderProps) {
  const [role, setRole] = useState<UserRole | null>(initialRole);
  const user = role ? MOCK_USERS[role] : null;

  const login = useCallback(async (_input: LoginRequest) => {
    setRole(UserRole.CUSTOMER);
  }, []);

  const register = useCallback(async (_input: RegisterRequest) => {
    setRole(UserRole.CUSTOMER);
  }, []);

  const logout = useCallback(async () => {
    setRole(null);
  }, []);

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
        accessToken: user ? "mock-memory-token" : null,
        isAuthenticated: Boolean(user),
        isLoading: false,
        login,
        register,
        logout,
        hasRole,
        setMockRole: setRole,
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
