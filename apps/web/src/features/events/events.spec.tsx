import React from "react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { AppProviders } from "@/App";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { AppRoutes } from "@/routes";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

function renderEvents() {
  return render(
    <AppProviders initialUser={null}>
      <MemoryRouter initialEntries={["/events"]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Public EventsPage and live featured events", () => {
  it("loads and filters published events", async () => {
    const user = userEvent.setup();
    renderEvents();

    expect(
      await screen.findByText("Synthwave Arena Tour 2026"),
    ).toBeInTheDocument();
    expect(screen.getByText("Champions Tech Summit")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search events"), "Symphony");
    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(
      await screen.findByText("National Symphony Gala"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Synthwave Arena Tour 2026"),
    ).not.toBeInTheDocument();
  });

  it("renders empty state when no events match", async () => {
    server.use(
      http.get(apiUrl(API_ENDPOINTS.events.list), () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 9, total: 0 }),
      ),
    );

    renderEvents();
    expect(
      await screen.findByText("No published events found"),
    ).toBeInTheDocument();
  });

  it("renders error state on API failure", async () => {
    server.use(
      http.get(apiUrl(API_ENDPOINTS.events.list), () =>
        HttpResponse.json(
          { error: { code: "INTERNAL_SERVER_ERROR", message: "DB down" } },
          { status: 500 },
        ),
      ),
    );

    renderEvents();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Failed to load events/i,
    );
  });
});
