import {
  createRoute,
  lazyRouteComponent,
  redirect,
  type AnyRootRoute,
} from "@tanstack/react-router";
import { textSearch } from "./filters";

const filters = textSearch("state", "q");
const datasets = () => import("@/features/analyst/datasets");
const analyses = () => import("@/features/analyst/analyses");
const alerts = () => import("@/features/analyst/alerts");
const reports = () => import("@/features/analyst/reports");

export const analystRoute = (root: AnyRootRoute) => {
  const analyst = createRoute({
    getParentRoute: () => root,
    path: "/analyst",
    beforeLoad: () => {
      // TODO(API): analyst.session - Require an active Financial Analyst membership in this workspace
      if (!import.meta.env.DEV) throw redirect({ to: "/login", replace: true });
    },
    component: lazyRouteComponent(
      () => import("@/features/analyst/analyst-layout"),
      "AnalystLayout",
    ),
  });
  const parent = { getParentRoute: () => analyst };
  return analyst.addChildren([
    createRoute({
      ...parent,
      path: "/",
      validateSearch: textSearch("month"),
      component: lazyRouteComponent(
        () => import("@/features/analyst/overview"),
        "OverviewPage",
      ),
    }),
    createRoute({
      ...parent,
      path: "/datasets",
      validateSearch: filters,
      component: lazyRouteComponent(datasets, "DatasetListPage"),
    }),
    createRoute({
      ...parent,
      path: "/datasets/new",
      component: lazyRouteComponent(
        () => import("@/features/analyst/upload"),
        "UploadPage",
      ),
    }),
    createRoute({
      ...parent,
      path: "/datasets/$datasetId",
      component: lazyRouteComponent(datasets, "DatasetPage"),
    }),
    createRoute({
      ...parent,
      path: "/analyses",
      validateSearch: filters,
      component: lazyRouteComponent(analyses, "RunListPage"),
    }),
    createRoute({
      ...parent,
      path: "/analyses/new",
      validateSearch: textSearch("dataset"),
      component: lazyRouteComponent(analyses, "NewRunPage"),
    }),
    createRoute({
      ...parent,
      path: "/analyses/$runId",
      component: lazyRouteComponent(analyses, "RunPage"),
    }),
    createRoute({
      ...parent,
      path: "/alerts",
      validateSearch: textSearch("month", "state", "q"),
      component: lazyRouteComponent(alerts, "AlertListPage"),
    }),
    createRoute({
      ...parent,
      path: "/alerts/$alertId",
      component: lazyRouteComponent(alerts, "AlertPage"),
    }),
    createRoute({
      ...parent,
      path: "/reports",
      component: lazyRouteComponent(reports, "ReportListPage"),
    }),
    createRoute({
      ...parent,
      path: "/reports/$month",
      component: lazyRouteComponent(reports, "ReportPage"),
    }),
  ]);
};
