import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import {
  ErrorCode,
  ResaleListingStatus,
  TicketStatus,
  UserRole,
  maxResalePrice,
} from "@urticketbuddy/contracts";
import { AuthProvider } from "@/lib/auth";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { ListResaleModal } from "./ListResaleModal";
import { ResaleMarketplacePage } from "./ResaleMarketplacePage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

describe("Resale UI (UTB-15 web)", () => {
  it("enforces exact 110% cap boundary and blocks +1 minor unit above cap", async () => {
    const user = userEvent.setup();
    const ticket = {
      id: "00000000-0000-4000-8000-000000000333",
      eventId: "00000000-0000-4000-8000-000000000101",
      eventSeatId: "00000000-0000-4000-8000-000000000222",
      orderId: "00000000-0000-4000-8000-000000000444",
      ownerId: "u-1",
      status: TicketStatus.ISSUED,
      seedVersion: 1,
      faceValueMinor: 10000,
      createdAt: new Date("2026-12-07T00:00:00.000Z"),
      updatedAt: new Date("2026-12-07T00:00:00.000Z"),
    };
    const cap = maxResalePrice(10000); // 11000

    let submittedPrice: number | null = null;
    server.use(
      http.post(apiUrl(API_ENDPOINTS.resale.listings), async ({ request }) => {
        const body = (await request.json()) as { askingPriceMinor: number };
        submittedPrice = body.askingPriceMinor;
        return HttpResponse.json({ id: "listing-1" }, { status: 201 });
      }),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <ListResaleModal ticket={ticket} onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    const input = screen.getByLabelText(/asking price/i);
    await user.clear(input);
    await user.type(input, String(cap + 1));

    expect(screen.getByRole("alert")).toHaveTextContent(/110% cap/i);
    expect(
      screen.getByRole("button", { name: /publish listing/i }),
    ).toBeDisabled();

    await user.clear(input);
    await user.type(input, String(cap));
    await user.click(screen.getByRole("button", { name: /publish listing/i }));
    expect(submittedPrice).toBe(cap);
  });

  it("handles 409 lost-race conflict cleanly on resale purchase", async () => {
    const user = userEvent.setup();
    const listingId = "00000000-0000-4000-8000-000000000666";

    server.use(
      http.get(apiUrl(API_ENDPOINTS.resale.listings), () =>
        HttpResponse.json([
          {
            id: listingId,
            ticketId: "00000000-0000-4000-8000-000000000333",
            eventId: "00000000-0000-4000-8000-000000000101",
            sellerId: "seller-other",
            askingPriceMinor: 11000,
            faceValueMinor: 10000,
            status: ResaleListingStatus.ACTIVE,
          },
        ]),
      ),
      http.post(apiUrl(API_ENDPOINTS.resale.purchase(listingId)), () =>
        HttpResponse.json(
          {
            error: {
              code: ErrorCode.CONFLICT,
              message: "Listing already locked or sold",
              requestId: "req-race",
            },
          },
          { status: 409 },
        ),
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider
          initialUser={{
            id: "buyer-1",
            email: "buyer@example.com",
            firstName: "Buyer",
            lastName: "One",
            role: UserRole.CUSTOMER,
            organizerTenantId: null,
            createdAt: "2026-01-01T00:00:00.000Z",
          }}
        >
          <ResaleMarketplacePage />
        </AuthProvider>
      </QueryClientProvider>,
    );

    await user.click(
      await screen.findByRole("button", { name: /buy resale ticket/i }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /listing no longer available/i,
    );
  });
});
