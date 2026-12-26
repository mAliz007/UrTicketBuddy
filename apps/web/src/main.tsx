import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { env } from "./lib/env";
import "./index.css";

// Automatically recover once if a live deployment replaced lazy-loaded JS chunk hashes.
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    const reloadKey = "utb:chunk-reload-attempted";
    if (!window.sessionStorage.getItem(reloadKey)) {
      event.preventDefault();
      window.sessionStorage.setItem(reloadKey, "1");
      window.location.reload();
    }
  });
}

async function enableMocking(): Promise<void> {
  if (!env.VITE_USE_MOCKS) {
    return;
  }
  const { worker } = await import("./mocks/browser");
  await worker.start();
}

void enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
