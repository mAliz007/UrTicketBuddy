import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { OrganizerOnboardingPage } from "./OrganizerOnboardingPage";
import { GateStaffPage } from "./GateStaffPage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

describe("Organizer Onboarding & Gate Staff (UTB-26)", () => {
  it("submits an organizer application and transitions to PENDING review state", async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <OrganizerOnboardingPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.type(
      screen.getByLabelText(/organization \/ venue name/i),
      "Karachi Dome",
    );
    await user.type(
      screen.getByLabelText(/business email/i),
      "ops@karachidome.pk",
    );
    await user.click(
      screen.getByRole("button", { name: /submit organizer application/i }),
    );

    expect(
      await screen.findByText(/application under review/i),
    ).toBeInTheDocument();
  });

  it("creates a gate-staff scanner account", async () => {
    const user = userEvent.setup();
    let created = false;
    server.use(
      http.post(apiUrl(API_ENDPOINTS.organizer.gateStaff), () => {
        created = true;
        return HttpResponse.json(
          {
            id: "staff-1",
            email: "gate1@arena.pk",
            firstName: "Ali",
            lastName: "Gate",
            isActive: true,
          },
          { status: 201 },
        );
      }),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <GateStaffPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.type(screen.getByLabelText(/scanner email/i), "gate1@arena.pk");
    await user.type(screen.getByLabelText(/first name/i), "Ali");
    await user.type(
      screen.getByLabelText(/temporary password/i),
      "StrongPass123",
    );
    await user.click(screen.getByRole("button", { name: /add gate staff/i }));

    await waitFor(() => {
      expect(created).toBe(true);
    });
  });
});
