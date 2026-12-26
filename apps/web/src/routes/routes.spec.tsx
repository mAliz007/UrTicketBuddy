import React from "react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { UserRole, type AuthUser } from "@urticketbuddy/contracts";
import { AppProviders } from "@/App";
import { AppRoutes } from "@/routes";

const adminUser: AuthUser = {
  id: "00000000-0000-4000-8000-000000000004",
  email: "admin@urticketbuddy.local",
  firstName: "Admin",
  lastName: "User",
  role: UserRole.ADMIN,
  organizerTenantId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function renderRoute(initialEntry: string) {
  return render(
    <AppProviders initialUser={adminUser}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Web shell route groups", () => {
  it.each([
    ["/", "Live seats, zero double-bookings."],
    ["/about", "About UrTicketBuddy"],
    ["/faq", "Frequently Asked Questions"],
    ["/partners", "Host your next event on UrTicketBuddy"],
    ["/events", "Browse Events"],
    ["/search", "Search Events"],
    ["/login", "Sign in"],
    ["/register", "Create account"],
    ["/wallet", "Ticket Wallet"],
    ["/account", "Account & Orders"],
    ["/resale", "Capped P2P Resale Marketplace"],
    ["/organizer", "Organizer Dashboard & Onboarding"],
    ["/gate", "Turnstile Gate Scanner"],
    ["/admin", "Admin Moderation & Audit Console"],
    ["/does-not-exist", "Page not found"],
  ])("renders %s route", async (path, expectedHeading) => {
    renderRoute(path);
    const heading = await screen.findByRole(
      "heading",
      {
        name: expectedHeading,
      },
      { timeout: 5000 },
    );
    expect(heading).toBeInTheDocument();
  });
});
