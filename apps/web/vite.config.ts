import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@urticketbuddy/contracts": fileURLToPath(
        new URL("../../packages/contracts/src/index.ts", import.meta.url),
      ),
      "@urticketbuddy/venue-engine": fileURLToPath(
        new URL("../../packages/venue-engine/src/index.ts", import.meta.url),
      ),
    },
  },
  server: {
    port: 5173,
    host: "localhost",
  },
});
