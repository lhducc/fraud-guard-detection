import {
  createRoute,
  lazyRouteComponent,
  redirect,
  type AnyRootRoute,
} from "@tanstack/react-router";
import {
  states,
  viewNames,
  type State,
  type View,
} from "@/features/admin/cases";
import type { ListSearch } from "@/features/admin/case-list";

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
  return admin.addChildren([
    createRoute({
      getParentRoute: () => admin,
      path: "/",
      validateSearch: (search: Record<string, unknown>): ListSearch => ({
        view: viewNames.find((v) => v === search.view) as View | undefined,
        state: Object.keys(states).find((s) => s === search.state) as
          State | undefined,
        q: search.q === undefined ? undefined : String(search.q as string),
      }),
      component: lazyRouteComponent(
        () => import("@/features/admin/case-list"),
        "CaseListPage",
      ),
    }),
    createRoute({
      getParentRoute: () => admin,
      path: "/cases/$caseId",
      component: lazyRouteComponent(
        () => import("@/features/admin/case-detail"),
        "CaseDetailPage",
      ),
    }),
  ]);
};
