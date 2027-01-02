import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi, afterEach } from "vitest";
import { accountRoutes, dashboardRoute } from "@/routes/home";
import { overview, periods, recent } from "./data";

vi.mock("./charts", () => ({
  Charts: ({ stats }: { stats: { total: number } }) => <p>{stats.total}</p>,
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
function mount(path: string) {
  vi.stubGlobal("scrollTo", vi.fn());
  const root = createRootRoute();
  const router = createRouter({
    routeTree: root.addChildren([...accountRoutes(root), dashboardRoute(root)]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
  return router;
}
test("login opens dashboard and switching organization clears prior results", async () => {
  const user = userEvent.setup();
  const router = mount("/login");
  await user.type(
    await screen.findByLabelText("Email", {}, { timeout: 5000 }),
    "minh@example.com",
  );
  await user.type(screen.getByLabelText("Mật khẩu"), "example1");
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
  expect(
    await screen.findByRole(
      "heading",
      { name: "Tổng quan" },
      { timeout: 5000 },
    ),
  ).toBeVisible();
  expect(router.state.location.pathname).toBe("/dashboard");
  // jsdom does not implement native dialog methods.
  const dialog = document.querySelector("dialog")!;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  expect(screen.getByText("GD-1082")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Xem tất cả" }));
  await user.type(screen.getByLabelText("Tìm giao dịch"), "Minh Phát");
  expect(within(dialog).getByText("GD-1082")).toBeVisible();
  expect(within(dialog).queryByText("GD-1081")).toBeNull();
  await user.click(within(dialog).getByText("GD-1082"));
  expect(within(dialog).getByText("Chi tiết giao dịch")).toBeVisible();
  await user.click(within(dialog).getByRole("button", { name: "Đóng" }));
  await user.selectOptions(screen.getByLabelText("Tháng báo cáo"), "11");
  expect(screen.getByText("9780")).toBeVisible();
  expect(screen.queryByText("GD-1082")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Chọn doanh nghiệp" }));
  await user.click(within(screen.getByRole("dialog")).getByText(/Hoàng Gia/));
  expect(screen.getByText(/Chưa có dữ liệu giao dịch/)).toBeVisible();
  expect(screen.queryByText("9780")).toBeNull();
}, 15000);
test("production redirects direct dashboard access", async () => {
  vi.stubEnv("DEV", false);
  const router = mount("/dashboard");
  expect(await screen.findByLabelText("Email")).toBeVisible();
  expect(router.state.location.pathname).toBe("/login");
});
test("chart daily values add up to the selected month's total", () => {
  for (const month of periods) {
    const data = overview("an-phat", month)!;
    expect(data.trend.reduce((sum, row) => sum + row.current, 0)).toBe(
      data.total,
    );
  }
});
test("anomaly figures match the alerts listed for each month", () => {
  const ids = new Set<string>();
  const expected = [147, 114, 98];
  periods.forEach((month, index) => {
    const data = overview("an-phat", month)!;
    const alerts = recent("an-phat", month);
    expect(alerts).toHaveLength(expected[index]!);
    expect(data.count).toBe(alerts.length);
    expect(data.count).toBeLessThan(data.total);
    expect(data.amount).toBe(alerts.reduce((sum, a) => sum + a.amount, 0));
    const dates = alerts.map((a) => a.date);
    expect(dates).toEqual([...dates].sort().reverse());
    alerts.forEach((a) => ids.add(a.id));
  });
  expect(ids.size).toBe(147 + 114 + 98);
});
