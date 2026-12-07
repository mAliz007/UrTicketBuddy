import React, { Suspense, lazy } from "react";
import { useRoutes, type RouteObject } from "react-router-dom";
import { RouteMetaManager, Spinner } from "@/components/ui";
import { publicRoutes } from "./public.routes";
import { customerRoutes } from "./customer.routes";
import { organizerRoutes } from "./organizer.routes";
import { gateRoutes } from "./gate.routes";
import { adminRoutes } from "./admin.routes";

const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

export const appRoutes: RouteObject[] = [
  ...publicRoutes,
  ...customerRoutes,
  ...organizerRoutes,
  ...gateRoutes,
  ...adminRoutes,
  {
    path: "*",
    element: <NotFoundPage />,
  },
];

export function AppRoutes() {
  const element = useRoutes(appRoutes);
  return (
    <>
      <RouteMetaManager />
      <Suspense
        fallback={
          <div className="flex min-h-[40vh] items-center justify-center">
            <Spinner size="lg" label="Loading page" />
          </div>
        }
      >
        {element}
      </Suspense>
    </>
  );
}
