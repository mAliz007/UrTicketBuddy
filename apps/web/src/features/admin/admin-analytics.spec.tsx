import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { AdminDashboardPage } from "./AdminDashboardPage";
import { OrganizerAnalyticsPage } from "./OrganizerAnalyticsPage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

const mockOverview = {
  users: { total: 10, organizers: 2, suspended: 1 },
  applications: { pending: 1 },
  events: { total: 6, published: 4 },
  orders: { total: 6, flagged: 0, grossVolumeMinor: 120000, currency: "PKR" },
  tickets: { issued: 9, checkedIn: 1, revoked: 0 },
  resale: { active: 2, sold: 1 },
  commissionRatePercent: 10,
};

describe("AdminDashboardPage & OrganizerAnalyticsPage (UTB-16 web)", () => {
  it("lists pending organizer applications and approves one with a single click", async () => {
    const user = userEvent.setup();
    const applicantUserId = "00000000-0000-4000-8000-000000000777";
    let approved = false;

    server.use(
      http.get(apiUrl(API_ENDPOINTS.admin.overview), () =>
        HttpResponse.json(mockOverview),
      ),
      http.get(apiUrl(API_ENDPOINTS.admin.commission), () =>
        HttpResponse.json({
          key: "commission_rate_percent",
          commissionRatePercent: 10,
          value: "10",
        }),
      ),
      http.get(apiUrl(API_ENDPOINTS.admin.organizerApplications), () =>
        HttpResponse.json({
          items: [
            {
              id: "00000000-0000-4000-8000-000000000888",
              userId: applicantUserId,
              organizationName: "Islamabad Acoustic Collective",
              contactEmail: "bookings@isbacoustic.pk",
              venueDescription: "500-seat rooftop amphitheater",
              status: "PENDING",
              rejectionReason: null,
              createdAt: "2026-01-10T10:00:00.000Z",
              applicant: {
                id: applicantUserId,
                email: "ali.raza@ticketbuddy.com",
                firstName: "Ali",
                lastName: "Raza",
                role: "CUSTOMER",
              },
            },
          ],
          page: 1,
          pageSize: 10,
          total: 1,
        }),
      ),
      http.patch(
        apiUrl(API_ENDPOINTS.admin.approveOrganizer(applicantUserId)),
        () => {
          approved = true;
          return HttpResponse.json({ success: true });
        },
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <AdminDashboardPage />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText("Islamabad Acoustic Collective"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^approve$/i }));
    expect(await screen.findByText(/organizer approved/i)).toBeInTheDocument();
    expect(approved).toBe(true);
  });

  it("requires confirmation dialog before executing destructive ticket revocation", async () => {
    const user = userEvent.setup();
    const ticketId = "00000000-0000-4000-8000-000000000555";
    let revoked = false;

    server.use(
      http.get(apiUrl(API_ENDPOINTS.admin.overview), () =>
        HttpResponse.json(mockOverview),
      ),
      http.get(apiUrl(API_ENDPOINTS.admin.commission), () =>
        HttpResponse.json({
          key: "commission_rate_percent",
          commissionRatePercent: 10,
          value: "10",
        }),
      ),
      http.get(apiUrl(API_ENDPOINTS.admin.organizerApplications), () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 10, total: 0 }),
      ),
      http.delete(apiUrl(API_ENDPOINTS.admin.revokeTicket(ticketId)), () => {
        revoked = true;
        return HttpResponse.json({ success: true });
      }),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <AdminDashboardPage />
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole("tab", { name: /fee settings/i }));

    await user.type(screen.getByLabelText(/ticket id/i), ticketId);
    await user.type(
      screen.getByLabelText(/revocation reason/i),
      "Confirmed chargeback",
    );
    await user.click(screen.getByRole("button", { name: /^revoke ticket$/i }));

    expect(
      screen.getByText(/confirm destructive admin action/i),
    ).toBeInTheDocument();
    expect(revoked).toBe(false);

    await user.click(screen.getByRole("button", { name: /confirm action/i }));
    expect(
      await screen.findByText(/action revoke-ticket completed/i),
    ).toBeInTheDocument();
    expect(revoked).toBe(true);
  });

  it("renders an empty chart state when entryVelocity has no buckets", async () => {
    const eventId = "00000000-0000-4000-8000-000000000101";
    server.use(
      http.get(apiUrl(API_ENDPOINTS.organizer.analytics(eventId)), () =>
        HttpResponse.json({
          eventId,
          totalRevenue: 250000,
          ticketsSold: 50,
          totalCapacity: 100,
          occupancyRate: 0.5,
          entryVelocity: [],
          holdStats: { held: 5, sold: 50 },
          resaleStats: {
            activeListings: 2,
            soldListings: 3,
            totalResaleVolume: 33000,
          },
        }),
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/organizer/analytics/${eventId}`]}>
          <Routes>
            <Route
              path="/organizer/analytics/:eventId"
              element={<OrganizerAnalyticsPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText(/no gate check-ins recorded yet/i),
    ).toBeInTheDocument();
  });
});
