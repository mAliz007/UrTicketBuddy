import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { ErrorCode } from "@urticketbuddy/contracts";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { OrganizerEventsPage } from "./OrganizerEventsPage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

describe("OrganizerEventsPage (UTB-24)", () => {
  it("validates required title on draft event form", async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <OrganizerEventsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole("button", { name: /\+ create event/i }));
    await user.click(screen.getByRole("button", { name: /save draft event/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /event title is required/i,
    );
  });

  it("shows structure lock confirmation and handles 409 STRUCTURE_LOCKED", async () => {
    const user = userEvent.setup();
    const draftId = "00000000-0000-4000-8000-000000000501";

    server.use(
      http.get(apiUrl(API_ENDPOINTS.events.list), () =>
        HttpResponse.json({
          items: [
            {
              id: draftId,
              name: "Arena Launch Night",
              status: "DRAFT",
              startTime: "2026-12-20T18:00:00.000Z",
              venueId: "00000000-0000-4000-8000-000000000099",
              availableSeats: 500,
              totalSeats: 500,
            },
          ],
          page: 1,
          pageSize: 10,
          total: 1,
        }),
      ),
      http.post(apiUrl(API_ENDPOINTS.events.publish(draftId)), () =>
        HttpResponse.json(
          {
            error: {
              code: ErrorCode.STRUCTURE_LOCKED,
              message: "Layout structure locked",
              requestId: "req-409",
            },
          },
          { status: 409 },
        ),
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <OrganizerEventsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Arena Launch Night")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /^publish$/i }));
    expect(
      screen.getByText(/permanently lock its venue layout structure/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /confirm publish/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /STRUCTURE_LOCKED/i,
    );
  });
});
