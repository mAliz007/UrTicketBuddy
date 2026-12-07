import React from "react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppProviders } from "@/App";
import { AppRoutes } from "@/routes";

function renderMarketing(initialEntry: string) {
  return render(
    <AppProviders initialUser={null}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Marketing static pages & 3D hero fallback", () => {
  it("renders HomePage with featured events and static fallback when reduced motion is enabled", async () => {
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    renderMarketing("/");
    expect(
      await screen.findByRole("heading", {
        name: /Live seats, zero double-bookings/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("hero-static-fallback")).toBeInTheDocument();
    expect(
      await screen.findByText("Synthwave Arena Tour 2026"),
    ).toBeInTheDocument();

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: originalMatchMedia,
    });
  });

  it("navigates across About and Partner landing pages", async () => {
    const user = userEvent.setup();
    renderMarketing("/about");
    expect(
      await screen.findByRole("heading", { name: "About UrTicketBuddy" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Partners" }));
    expect(
      await screen.findByRole("heading", {
        name: /Host your next event on UrTicketBuddy/i,
      }),
    ).toBeInTheDocument();
  });

  it("toggles FAQ accordion items with aria-expanded", async () => {
    const user = userEvent.setup();
    renderMarketing("/faq");

    const secondQuestion = await screen.findByRole("button", {
      name: /Why does my ticket QR code change every 30 seconds/i,
    });
    expect(secondQuestion).toHaveAttribute("aria-expanded", "false");

    await user.click(secondQuestion);
    expect(secondQuestion).toHaveAttribute("aria-expanded", "true");

    await user.click(secondQuestion);
    expect(secondQuestion).toHaveAttribute("aria-expanded", "false");
  });

  it("renders Privacy Policy, Terms, per-route SEO meta, and cookie banner", async () => {
    const user = userEvent.setup();
    renderMarketing("/privacy");

    expect(
      await screen.findByRole("heading", { name: "Privacy Policy" }),
    ).toBeInTheDocument();
    expect(document.title).toContain("Privacy Policy");
    expect(
      screen.getAllByText(/Fortune Residency, Street 26/i).length,
    ).toBeGreaterThan(0);

    const cookieAck = screen.queryByRole("button", {
      name: /Acknowledge cookie notice/i,
    });
    if (cookieAck) {
      await user.click(cookieAck);
      expect(
        screen.queryByRole("button", { name: /Acknowledge cookie notice/i }),
      ).not.toBeInTheDocument();
    }

    await user.click(
      screen.getAllByRole("link", { name: /Terms & Conditions/i })[0]!,
    );
    expect(
      await screen.findByRole("heading", { name: "Terms and Conditions" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toContain("Terms & Conditions");
    });
  });
});
