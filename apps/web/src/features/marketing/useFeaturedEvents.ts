import type { SearchEventItem } from "@urticketbuddy/contracts";

export const MOCK_FEATURED_EVENTS: SearchEventItem[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Synthwave Arena Tour 2026",
    description:
      "Live electronic showcase with full 360-degree stage lighting.",
    city: "Lahore",
    category: "Music",
    startsAt: "2026-12-20T19:00:00.000Z",
    status: "PUBLISHED",
    venueId: "22222222-2222-4222-8222-222222222222",
    venueName: "Alhamra Open Arena",
    location: { lat: 31.5546, lon: 74.3572 },
    minPrice: 4500,
    maxPrice: 18500,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    title: "Champions Tech Summit",
    description:
      "Distributed systems, high-concurrency engineering, and live demos.",
    city: "Karachi",
    category: "Conference",
    startsAt: "2027-01-12T09:30:00.000Z",
    status: "PUBLISHED",
    venueId: "44444444-4444-4444-8444-444444444444",
    venueName: "Expo Center Hall A",
    location: { lat: 24.9056, lon: 67.0822 },
    minPrice: 2500,
    maxPrice: 9500,
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    title: "National Symphony Gala",
    description: "Evening orchestral performance with tiered acoustic seating.",
    city: "Islamabad",
    category: "Theater",
    startsAt: "2027-01-25T18:30:00.000Z",
    status: "PUBLISHED",
    venueId: "66666666-6666-4666-8666-666666666666",
    venueName: "PNCA Auditorium",
    location: { lat: 33.7294, lon: 73.0931 },
    minPrice: 3500,
    maxPrice: 14000,
  },
];

export interface UseFeaturedEventsResult {
  data: SearchEventItem[];
  isLoading: boolean;
  isError: boolean;
}

/**
 * Step 3 mock implementation; Step 4 (UTB-27) switches this hook to GET /api/v1/events.
 */
export function useFeaturedEvents(): UseFeaturedEventsResult {
  return {
    data: MOCK_FEATURED_EVENTS,
    isLoading: false,
    isError: false,
  };
}
