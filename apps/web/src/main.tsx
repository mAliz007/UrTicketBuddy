import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { env } from "./lib/env";
import "./index.css";

async function enableMocking(): Promise<void> {
  if (!env.VITE_USE_MOCKS) {
    return;
  }
  const { worker } = await import("./mocks/browser");
  await worker.start({ onUnhandledRequest: "bypass" });
}

void enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
