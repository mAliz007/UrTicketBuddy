import React from "react";
import { PublicLayout } from "./PublicLayout";

/**
 * Reuse PublicLayout so customer routes (/wallet, /account, /checkout) keep the exact same header & navbar.
 */
export function CustomerLayout() {
  return <PublicLayout />;
}
