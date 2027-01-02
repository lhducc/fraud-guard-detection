import { createRoute, type AnyRootRoute } from "@tanstack/react-router";
import { ConnectionPage } from "@/features/connection/connection-page";
import { LandingPage } from "@/features/landing/landing-page";
export const homeRoute = (root: AnyRootRoute) =>
  createRoute({
    getParentRoute: () => root,
    path: "/",
    component: LandingPage,
  });
export const statusRoute = (root: AnyRootRoute) =>
  createRoute({
    getParentRoute: () => root,
    path: "/status",
    component: ConnectionPage,
  });
