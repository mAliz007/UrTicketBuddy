import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { OrderStatus, UserRole } from "@urticketbuddy/contracts";
import { AuthProvider } from "@/lib/auth";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { AccountPage } from "./AccountPage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

describe("AccountPage (UTB-25)", () => {
  it("updates profile and renders order history with wallet link", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(apiUrl(API_ENDPOINTS.users.profile), () =>
        HttpResponse.json({
          firstName: "Amina",
          lastName: "Khan",
          email: "amina@example.com",
        }),
      ),
      http.put(apiUrl(API_ENDPOINTS.users.profile), () =>
        HttpResponse.json({
          firstName: "Amina",
          lastName: "Malik",
          email: "amina@example.com",
        }),
      ),
      http.get(apiUrl(API_ENDPOINTS.orders.myOrders), () =>
        HttpResponse.json({
          items: [
            {
              id: "00000000-0000-4000-8000-000000000888",
              userId: "u-1",
              eventId: "00000000-0000-4000-8000-000000000101",
              totalAmount: 15000,
              currency: "PKR",
              status: OrderStatus.COMPLETED,
              createdAt: "2026-12-07T00:00:00.000Z",
              updatedAt: "2026-12-07T00:00:00.000Z",
            },
          ],
        }),
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider
          initialUser={{
            id: "u-1",
            email: "amina@example.com",
            firstName: "Amina",
            lastName: "Khan",
            role: UserRole.CUSTOMER,
            organizerTenantId: null,
            createdAt: "2026-01-01T00:00:00.000Z",
          }}
        >
          <MemoryRouter>
            <AccountPage />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/view tickets/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/last name/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /edit profile/i }));

    const lastNameInput = await screen.findByLabelText(/last name/i);
    await user.clear(lastNameInput);
    await user.type(lastNameInput, "Malik");
    await user.click(screen.getByRole("button", { name: /save profile/i }));

    expect(
      await screen.findByText(/profile updated successfully/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /edit profile/i }),
    ).toBeInTheDocument();
  });
});
