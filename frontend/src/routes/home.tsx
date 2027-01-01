import { createRoute, type AnyRootRoute } from "@tanstack/react-router";
import { ConnectionPage } from "@/features/connection/connection-page";
export const homeRoute = (root: AnyRootRoute) =>
  createRoute({
    getParentRoute: () => root,
    path: "/",
    component: ConnectionPage,
  });
