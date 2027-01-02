import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRoute,
  createRouter,
  RouterProvider,
  Outlet,
} from "@tanstack/react-router";
import { homeRoute, statusRoute, accountRoutes } from "@/routes/home";
import "@/styles/globals.css";

const rootRoute = createRootRoute({ component: Outlet });
const router = createRouter({
  routeTree: rootRoute.addChildren([
    homeRoute(rootRoute),
    ...accountRoutes(rootRoute),
    statusRoute(rootRoute),
  ]),
});
const queryClient = new QueryClient();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
