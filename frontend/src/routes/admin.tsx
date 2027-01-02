import {
  createRoute,
  lazyRouteComponent,
  redirect,
  type AnyRootRoute,
} from "@tanstack/react-router";
import { viewNames } from "@/features/admin/cases";

const text = (value: unknown) =>
  value === undefined ? undefined : String(value as string);
const filters = (search: Record<string, unknown>) => ({
  state: text(search.state),
  q: text(search.q),
});
const organizations = () => import("@/features/admin/organizations");
const plans = () => import("@/features/admin/plans");

export const adminRoute = (root: AnyRootRoute) => {
  const admin = createRoute({
    getParentRoute: () => root,
    path: "/admin",
    beforeLoad: () => {
      // TODO(API): admin.session - Require a verified platform administrator, separate from workspace accounts
      if (!import.meta.env.DEV) throw redirect({ to: "/login", replace: true });
    },
    component: lazyRouteComponent(
      () => import("@/features/admin/admin-layout"),
      "AdminLayout",
    ),
  });
  const parent = { getParentRoute: () => admin };
  return admin.addChildren([
    createRoute({
      ...parent,
      path: "/",
      component: lazyRouteComponent(
        () => import("@/features/admin/overview"),
        "OverviewPage",
      ),
    }),
    createRoute({
      ...parent,
      path: "/verifications",
      validateSearch: (search: Record<string, unknown>) => ({
        view: viewNames.find((v) => v === search.view),
        ...filters(search),
      }),
      component: lazyRouteComponent(
        () => import("@/features/admin/case-list"),
        "CaseListPage",
      ),
    }),
    createRoute({
      ...parent,
      path: "/verifications/$caseId",
      component: lazyRouteComponent(
        () => import("@/features/admin/case-detail"),
        "CaseDetailPage",
      ),
    }),
    createRoute({
      ...parent,
      path: "/organizations",
      validateSearch: filters,
      component: lazyRouteComponent(organizations, "OrganizationListPage"),
    }),
    createRoute({
      ...parent,
      path: "/organizations/$slug",
      component: lazyRouteComponent(organizations, "OrganizationPage"),
    }),
    createRoute({
      ...parent,
      path: "/plans",
      component: lazyRouteComponent(plans, "PlanListPage"),
    }),
    createRoute({
      ...parent,
      path: "/plans/$planId",
      component: lazyRouteComponent(plans, "PlanPage"),
    }),
    createRoute({
      ...parent,
      path: "/payments",
      validateSearch: filters,
      component: lazyRouteComponent(
        () => import("@/features/admin/payments"),
        "PaymentListPage",
      ),
    }),
    createRoute({
      ...parent,
      path: "/activity",
      validateSearch: filters,
      component: lazyRouteComponent(
        () => import("@/features/admin/activity"),
        "ActivityPage",
      ),
    }),
  ]);
};
