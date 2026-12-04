import React from "react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { AppProviders } from "@/App";
import { AppRoutes } from "@/routes";

function renderRoute(initialEntry: string) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Web shell route groups", () => {
  it.each([
    ["/", "UrTicketBuddy", "heading"],
    ["/events", "Browse Events", "heading"],
    ["/wallet", "Ticket Wallet", "heading"],
    ["/organizer", "Organizer Dashboard", "heading"],
    ["/gate", "Gate Scanner", "heading"],
    ["/admin", "Admin Console", "heading"],
    ["/does-not-exist", "Page not found", "heading"],
  ])("renders %s route", async (path, expectedHeading) => {
    renderRoute(path);
    const heading = await screen.findByRole("heading", {
      name: expectedHeading,
    });
    expect(heading).toBeInTheDocument();
  });
});
