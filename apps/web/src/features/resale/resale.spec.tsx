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
import { minorToMajorInput } from "@/lib/format";
import { server } from "@/mocks/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ListResaleModal } from "./ListResaleModal";
import { ResaleCheckoutPage } from "./ResaleCheckoutPage";
import { ResaleMarketplacePage } from "./ResaleMarketplacePage";
import { WalletPage } from "@/features/wallet/WalletPage";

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
    await user.type(input, minorToMajorInput(cap + 1));

    expect(screen.getByRole("alert")).toHaveTextContent(/110% cap/i);
    expect(
      screen.getByRole("button", { name: /publish listing/i }),
    ).toBeDisabled();

    await user.clear(input);
    await user.type(input, minorToMajorInput(cap));
    await user.click(screen.getByRole("button", { name: /publish listing/i }));
    expect(submittedPrice).toBe(cap);
  });

  it("converts whole-number major price input (8000 -> 800000 minor units = PKR 8,000.00)", async () => {
    const user = userEvent.setup();
    const ticket = {
      id: "00000000-0000-4000-8000-000000000334",
      eventId: "00000000-0000-4000-8000-000000000101",
      eventSeatId: "00000000-0000-4000-8000-000000000222",
      orderId: "00000000-0000-4000-8000-000000000444",
      ownerId: "u-1",
      status: TicketStatus.ISSUED,
      seedVersion: 1,
      faceValueMinor: 800000, // PKR 8,000.00
      createdAt: new Date("2026-12-07T00:00:00.000Z"),
      updatedAt: new Date("2026-12-07T00:00:00.000Z"),
    };

    let submittedPrice: number | null = null;
    server.use(
      http.post(apiUrl(API_ENDPOINTS.resale.listings), async ({ request }) => {
        const body = (await request.json()) as { askingPriceMinor: number };
        submittedPrice = body.askingPriceMinor;
        return HttpResponse.json({ id: "listing-8000" }, { status: 201 });
      }),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <ListResaleModal ticket={ticket} onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    const input = screen.getByLabelText(/asking price/i);
    await user.clear(input);
    await user.type(input, "8000");
    expect(
      screen.getByText(/Will be listed at PKR\s*8,000\.00/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /publish listing/i }));
    expect(submittedPrice).toBe(800000);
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
          <MemoryRouter initialEntries={["/resale"]}>
            <Routes>
              <Route path="/resale" element={<ResaleMarketplacePage />} />
              <Route
                path="/resale/checkout/:listingId"
                element={<ResaleCheckoutPage />}
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    await user.click(
      await screen.findByRole("button", { name: /buy resale ticket/i }),
    );
    expect(
      await screen.findByRole("heading", { name: /resale checkout/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /pay pkr/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /listing no longer available/i,
    );
  });

  it("sends Idempotency-Key header on resale purchase and reuses it across 5xx retry", async () => {
    const user = userEvent.setup();
    const listingId = "00000000-0000-4000-8000-000000000777";
    const seenKeys: string[] = [];
    let attempt = 0;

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
      http.post(
        apiUrl(API_ENDPOINTS.resale.purchase(listingId)),
        ({ request }) => {
          attempt += 1;
          seenKeys.push(request.headers.get("Idempotency-Key") ?? "");
          if (attempt === 1) {
            return HttpResponse.json(
              {
                error: {
                  code: ErrorCode.INTERNAL_SERVER_ERROR,
                  message: "Temporary gateway timeout",
                },
              },
              { status: 503 },
            );
          }
          return HttpResponse.json({ listingId, status: "SOLD" });
        },
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider
          initialUser={{
            id: "buyer-2",
            email: "buyer2@example.com",
            firstName: "Buyer",
            lastName: "Two",
            role: UserRole.CUSTOMER,
            organizerTenantId: null,
            createdAt: "2026-01-01T00:00:00.000Z",
          }}
        >
          <MemoryRouter initialEntries={["/resale"]}>
            <Routes>
              <Route path="/resale" element={<ResaleMarketplacePage />} />
              <Route
                path="/resale/checkout/:listingId"
                element={<ResaleCheckoutPage />}
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    const buyBtn = await screen.findByRole("button", {
      name: /buy resale ticket/i,
    });
    await user.click(buyBtn);
    expect(
      await screen.findByRole("heading", { name: /resale checkout/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /pay pkr/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Temporary gateway timeout/i,
    );

    await user.click(screen.getByRole("button", { name: /pay pkr/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      /Resale Ticket Purchased!/i,
    );
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).not.toBe("");
    expect(seenKeys[1]).toBe(seenKeys[0]);
  });

  it("hides List for Resale button in WalletPage after a ticket is listed", async () => {
    const user = userEvent.setup();
    const ticketId = "00000000-0000-4000-8000-000000000888";

    server.use(
      http.get(apiUrl(API_ENDPOINTS.tickets.myTickets), () =>
        HttpResponse.json([
          {
            id: ticketId,
            eventId: "00000000-0000-4000-8000-000000000101",
            eventSeatId: "00000000-0000-4000-8000-000000000222",
            orderId: "00000000-0000-4000-8000-000000000444",
            ownerId: "u-1",
            status: TicketStatus.ISSUED,
            seedVersion: 1,
            faceValueMinor: 10000,
            createdAt: "2026-12-07T00:00:00.000Z",
            updatedAt: "2026-12-07T00:00:00.000Z",
          },
        ]),
      ),
      http.get(apiUrl(API_ENDPOINTS.resale.listings), () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 100, total: 0 }),
      ),
      http.post(apiUrl(API_ENDPOINTS.resale.listings), () =>
        HttpResponse.json(
          {
            id: "00000000-0000-4000-8000-000000000999",
            ticketId,
            askingPriceMinor: 11000,
            status: ResaleListingStatus.ACTIVE,
          },
          { status: 201 },
        ),
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <WalletPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const listBtn = await screen.findByRole("button", {
      name: /list for resale/i,
    });
    await user.click(listBtn);
    await user.click(
      await screen.findByRole("button", { name: /publish listing/i }),
    );

    expect(await screen.findByText(/listed for resale/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /list for resale/i }),
    ).not.toBeInTheDocument();
  });
});
