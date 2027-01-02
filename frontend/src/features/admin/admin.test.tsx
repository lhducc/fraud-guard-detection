import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { adminRoute } from "@/routes/admin";
import { accountRoutes } from "@/routes/home";
import { decide, initialCases, stateOf, viewOf } from "./cases";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
function mount(path: string) {
  vi.stubGlobal("scrollTo", vi.fn());
  const root = createRootRoute();
  const router = createRouter({
    routeTree: root.addChildren([...accountRoutes(root), adminRoute(root)]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
  return router;
}
const slow = { timeout: 5000 };
const sample = (id: string) => initialCases().find((c) => c.id === id)!;

test("rejecting needs a reason, then moves the case out of the queue", async () => {
  const user = userEvent.setup();
  mount("/admin");
  await user.click(
    await screen.findByRole("link", { name: /Sông Xanh/ }, slow),
  );
  await screen.findByRole("heading", { name: /Sông Xanh/ }, slow);
  await user.click(screen.getByRole("button", { name: "Từ chối" }));
  await user.click(
    screen.getByRole("button", { name: /Từ chối: .*Sông Xanh/ }),
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Nhập lý do từ chối.");
  await user.type(screen.getByLabelText("Lý do từ chối"), "Giấy tờ bị mờ");
  expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  await user.click(
    screen.getByRole("button", { name: /Từ chối: .*Sông Xanh/ }),
  );
  expect(screen.getByText("Giấy tờ bị mờ")).toBeVisible();
  // The earlier history stays in place.
  expect(screen.getByText("Nộp giấy tờ xác minh")).toBeVisible();
  const menu = within(
    screen.getByRole("navigation", { name: "Quản trị nền tảng" }),
  );
  await user.click(menu.getByRole("link", { name: "Hồ sơ chờ duyệt" }));
  await screen.findByRole("heading", { name: "Hồ sơ chờ duyệt" }, slow);
  expect(screen.queryByText(/Sông Xanh/)).toBeNull();
  await user.click(menu.getByRole("link", { name: "Đã xử lý" }));
  expect(await screen.findByText(/Sông Xanh/, {}, slow)).toBeVisible();
}, 20000);

test("search and state filters narrow the list and can be cleared", async () => {
  const user = userEvent.setup();
  const router = mount("/admin?view=queue&state=info");
  expect(await screen.findByText(/Bắc Hà/, {}, slow)).toBeVisible();
  expect(screen.queryByText(/Sông Xanh/)).toBeNull();
  await user.type(screen.getByLabelText("Tìm doanh nghiệp"), "sông xanh");
  await user.click(await screen.findByRole("button", { name: "Xóa bộ lọc" }));
  expect(await screen.findByText(/Sông Xanh/)).toBeVisible();
  expect(router.state.location.search).toMatchObject({ view: "queue" });
}, 20000);

test("a case without documents offers no decision", async () => {
  mount("/admin/cases/HS-0239");
  expect(
    await screen.findByText(/chưa nộp giấy tờ nên chưa thể/, {}, slow),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: "Duyệt" })).toBeNull();
}, 10000);

test("production redirects administration to sign-in", async () => {
  vi.stubEnv("DEV", false);
  const router = mount("/admin");
  expect(await screen.findByLabelText("Email", {}, slow)).toBeVisible();
  expect(router.state.location.pathname).toBe("/login");
}, 10000);

test("post-review keeps the automatic approval in the history", () => {
  const before = sample("HS-0247");
  const confirmed = decide(before, "confirm", "");
  expect(confirmed.status).toBe("verified");
  expect(stateOf(confirmed)).toBe("confirmed");
  const revoked = decide(confirmed, "revoke", "Sai người đại diện");
  expect(viewOf(revoked)).toBe("post-review");
  expect(revoked.events.slice(-before.events.length)).toEqual(before.events);
  expect(revoked.events).toHaveLength(before.events.length + 2);
  const reopened = decide(revoked, "reopen", "Có giấy tờ mới");
  expect(viewOf(reopened)).toBe("queue");
  expect(viewOf(decide(reopened, "approve", ""))).toBe("resolved");
});
