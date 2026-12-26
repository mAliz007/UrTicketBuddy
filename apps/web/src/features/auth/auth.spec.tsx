import React from "react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { ErrorCode, UserRole, type AuthUser } from "@urticketbuddy/contracts";
import { AppProviders } from "@/App";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { AppRoutes } from "@/routes";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

const customerUser: AuthUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "customer@urticketbuddy.local",
  firstName: "Demo",
  lastName: "Customer",
  role: UserRole.CUSTOMER,
  organizerTenantId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const organizerUser: AuthUser = {
  id: "00000000-0000-4000-8000-000000000002",
  email: "organizer@ticketbuddy.com",
  firstName: "Arena",
  lastName: "Organizer",
  role: UserRole.ORGANIZER,
  organizerTenantId: "10000000-0000-4000-8000-000000000001",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const adminUser: AuthUser = {
  id: "00000000-0000-4000-8000-000000000004",
  email: "admin@urticketbuddy.local",
  firstName: "Admin",
  lastName: "User",
  role: UserRole.ADMIN,
  organizerTenantId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function renderWithAuth(initialEntry: string, initialUser: AuthUser | null) {
  return render(
    <AppProviders initialUser={initialUser}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Auth screens and ProtectedRoute", () => {
  it("logs in successfully and navigates home", async () => {
    const user = userEvent.setup();
    renderWithAuth("/login", null);

    await user.type(
      await screen.findByLabelText("Email"),
      "customer@urticketbuddy.local",
    );
    await user.type(screen.getByLabelText("Password"), "secret1234");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByRole(
        "heading",
        {
          name: "Live seats, zero double-bookings.",
        },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
  });

  it("shows throttling guidance on 429 login response", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(apiUrl(API_ENDPOINTS.auth.login), () =>
        HttpResponse.json(
          {
            error: {
              code: ErrorCode.TOO_MANY_REQUESTS,
              message: "ThrottlerException: Too Many Requests",
            },
          },
          { status: 429 },
        ),
      ),
    );

    renderWithAuth("/login", null);
    await user.type(
      await screen.findByLabelText("Email"),
      "customer@urticketbuddy.local",
    );
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Too many login attempts/i,
    );
  });

  it("renders RegisterPage without any role field and submits customer registration", async () => {
    const user = userEvent.setup();
    let capturedBody: Record<string, unknown> | null = null;
    server.use(
      http.post(apiUrl(API_ENDPOINTS.auth.register), async ({ request }) => {
        capturedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          { user: customerUser, accessToken: "tok" },
          { status: 201 },
        );
      }),
    );

    renderWithAuth("/register", null);
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();

    await user.type(await screen.findByLabelText("First name"), "Ada");
    await user.type(screen.getByLabelText("Last name"), "Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "strongpass123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByRole(
        "heading",
        {
          name: "Live seats, zero double-bookings.",
        },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(capturedBody).toEqual({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      password: "strongpass123",
    });
  });

  it("sends ADMIN straight to Admin Moderation & Audit Console after login even when redirected from /wallet", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(apiUrl(API_ENDPOINTS.auth.login), () =>
        HttpResponse.json({ user: adminUser, accessToken: "admin-tok" }),
      ),
    );

    renderWithAuth("/wallet", null);

    await user.type(
      await screen.findByLabelText("Email"),
      "admin@urticketbuddy.local",
    );
    await user.type(screen.getByLabelText("Password"), "MoeezAdmin@2026!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByRole(
        "heading",
        { name: "Admin Moderation & Audit Console" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
  });

  it("sends ORGANIZER straight to Organizer Dashboard after login, redirects /wallet to /organizer, and allows /gate", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(apiUrl(API_ENDPOINTS.auth.login), () =>
        HttpResponse.json({ user: organizerUser, accessToken: "org-tok" }),
      ),
    );

    const loginView = renderWithAuth("/wallet", null);
    await user.type(
      await screen.findByLabelText("Email"),
      "organizer@ticketbuddy.com",
    );
    await user.type(screen.getByLabelText("Password"), "TicketBuddy@2026!");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByRole(
        "heading",
        { name: "Organizer Dashboard & Onboarding" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    loginView.unmount();

    const walletRedirect = renderWithAuth("/wallet", organizerUser);
    expect(
      await screen.findByRole("heading", {
        name: "Organizer Dashboard & Onboarding",
      }),
    ).toBeInTheDocument();
    walletRedirect.unmount();

    const gateView = renderWithAuth("/gate", organizerUser);
    expect(
      await screen.findByRole(
        "heading",
        { name: "Turnstile Gate Scanner" },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    gateView.unmount();
  });

  it("redirects unauthenticated users from protected routes to /login", async () => {
    renderWithAuth("/wallet", null);
    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument();
  });

  it("shows 403 Forbidden screen when user has wrong role on non-stealth routes", async () => {
    renderWithAuth("/gate", customerUser);
    expect(
      await screen.findByRole("heading", { name: "Access denied" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/403 Forbidden/i);
  });

  it("gates /admin strictly to ADMIN role (redirects guests, 403 for customers, renders console for admins)", async () => {
    const guestAdmin = renderWithAuth("/admin", null);
    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument();
    guestAdmin.unmount();

    const customerAdmin = renderWithAuth("/admin", customerUser);
    expect(
      await screen.findByRole("heading", { name: "Access denied" }),
    ).toBeInTheDocument();
    customerAdmin.unmount();

    const adminView = renderWithAuth("/admin", adminUser);
    expect(
      await screen.findByRole("heading", {
        name: "Admin Moderation & Audit Console",
      }),
    ).toBeInTheDocument();
    adminView.unmount();
  });

  it("allows CUSTOMER to visit /organizer to apply, while gating studio sub-routes with organizer onboarding CTA", async () => {
    renderWithAuth("/organizer", customerUser);
    expect(
      await screen.findByRole("heading", {
        name: "Organizer Dashboard & Onboarding",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Become an Organizer" }),
    ).toBeInTheDocument();
  });

  it("displays how-to-become-organizer instructions and Apply CTA when CUSTOMER visits studio-only route", async () => {
    renderWithAuth("/organizer/venues/new", customerUser);
    expect(
      await screen.findByRole("heading", { name: "Access denied" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/How to become an Organizer:/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Apply as an Organizer/i }),
    ).toHaveAttribute("href", "/organizer");
  });
});
