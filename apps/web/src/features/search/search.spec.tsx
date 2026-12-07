import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { MOCK_FEATURED_EVENTS } from "@/features/marketing/useFeaturedEvents";
import { SearchBar } from "./SearchBar";
import { SearchPage } from "./SearchPage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

function renderSearchPage(initialUrl = "/search") {
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <SearchPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("SearchBar & SearchPage (UTB-11 web)", () => {
  it("debounces suggestion requests and supports keyboard navigation", async () => {
    const user = userEvent.setup();
    const suggestSpy = vi.fn();

    server.use(
      http.get(apiUrl(API_ENDPOINTS.search.suggest), ({ request }) => {
        const q = new URL(request.url).searchParams.get("q") ?? "";
        suggestSpy(q);
        return HttpResponse.json({
          suggestions: [
            {
              id: MOCK_FEATURED_EVENTS[0].id,
              title: MOCK_FEATURED_EVENTS[0].title,
              city: MOCK_FEATURED_EVENTS[0].city,
            },
            {
              id: MOCK_FEATURED_EVENTS[1].id,
              title: MOCK_FEATURED_EVENTS[1].title,
              city: MOCK_FEATURED_EVENTS[1].city,
            },
          ],
        });
      }),
    );

    const onSelect = vi.fn();
    function Harness() {
      const [val, setVal] = React.useState("");
      return (
        <QueryClientProvider client={queryClient}>
          <SearchBar
            value={val}
            onChange={setVal}
            onSubmit={vi.fn()}
            onSelectSuggestion={onSelect}
            debounceMs={80}
          />
        </QueryClientProvider>
      );
    }

    render(<Harness />);
    const input = screen.getByRole("combobox", { name: /search events/i });
    await user.type(input, "symph");

    // Debounce coalesces keystrokes into a single request for the settled query.
    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });
    expect(suggestSpy).toHaveBeenCalledTimes(1);
    expect(suggestSpy).toHaveBeenCalledWith("symph");

    // Keyboard navigation: ArrowDown twice -> second suggestion, Enter selects it.
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        id: MOCK_FEATURED_EVENTS[1].id,
        title: MOCK_FEATURED_EVENTS[1].title,
      }),
    );
  });

  it("renders empty result state when no events match filters", async () => {
    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(
        screen.getByText(MOCK_FEATURED_EVENTS[0].title),
      ).toBeInTheDocument();
    });

    const input = screen.getByRole("combobox", { name: /search events/i });
    await user.type(input, "NonExistentEventXYZ{Enter}");

    await waitFor(() => {
      expect(screen.getByText(/no matching events found/i)).toBeInTheDocument();
    });
  });

  it("renders transparently when backend answers via postgres-fallback", async () => {
    server.use(
      http.get(apiUrl(API_ENDPOINTS.search.events), () => {
        return HttpResponse.json(
          {
            items: [MOCK_FEATURED_EVENTS[0]],
            page: 1,
            pageSize: 12,
            total: 1,
          },
          { headers: { "X-Search-Backend": "postgres-fallback" } },
        );
      }),
    );

    renderSearchPage();

    await waitFor(() => {
      expect(
        screen.getByText(MOCK_FEATURED_EVENTS[0].title),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/showing 1 of 1 event/i)).toBeInTheDocument();
  });
});
