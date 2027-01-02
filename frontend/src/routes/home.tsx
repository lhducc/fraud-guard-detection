import {
  createRoute,
  redirect,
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
export const dashboardRoute = (root: AnyRootRoute) =>
  createRoute({
    getParentRoute: () => root,
    path: "/dashboard",
    beforeLoad: () => {
      // TODO(API): auth.session - Require a verified session and active membership
      if (!import.meta.env.DEV) throw redirect({ to: "/login", replace: true });
    },
    component: lazyRouteComponent(
      () => import("@/features/dashboard/dashboard-page"),
      "DashboardPage",
    ),
  });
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
