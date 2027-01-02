import {
  createRoute,
  lazyRouteComponent,
  type AnyRootRoute,
} from "@tanstack/react-router";
import { ConnectionPage } from "@/features/connection/connection-page";
import { LandingPage } from "@/features/landing/landing-page";
const account = () => import("@/features/auth/account-page");
export const accountRoutes = (root: AnyRootRoute) => [
  createRoute({
    getParentRoute: () => root,
    path: "/login",
    component: lazyRouteComponent(account, "LoginPage"),
  }),
  createRoute({
    getParentRoute: () => root,
    path: "/register",
    component: lazyRouteComponent(account, "RegisterPage"),
  }),
];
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
