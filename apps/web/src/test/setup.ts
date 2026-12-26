import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { queryClient } from "@/lib/query";
import { server } from "@/mocks/server";
import { useAuthStore } from "@/stores/authStore";

beforeAll(() => {
  if (typeof window !== "undefined") {
    window.scrollTo = () => undefined;
  }
  server.listen();
  queryClient.setDefaultOptions({
    queries: { retry: 0, staleTime: 0 },
  });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  queryClient.clear();
  useAuthStore.setState({ user: null, accessToken: null, isLoading: true });
});

afterAll(() => {
  server.close();
});
