import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { test, expect } from "vitest";
import { ConnectionPage } from "./connection-page";

test("rejects a non-UP response and lets the user retry", async () => {
  const path = "*/actuator/health";
  const server = setupServer(
    http.get(path, () => HttpResponse.json({ status: "DOWN" })),
  );
  server.listen({ onUnhandledRequest: "error" });
  try {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ConnectionPage />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Chưa kết nối được")).toBeVisible();
    server.use(
      http.get(path, () =>
        HttpResponse.json({ status: "UP", groups: ["readiness"] }),
      ),
    );
    await userEvent.click(screen.getByRole("button", { name: "Kiểm tra lại" }));
    expect(await screen.findByText("Đã kết nối")).toBeVisible();
  } finally {
    server.close();
  }
});
