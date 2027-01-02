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
  mount("/admin/verifications");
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
  const router = mount("/admin/verifications?view=queue&state=info");
  expect(await screen.findByText(/Bắc Hà/, {}, slow)).toBeVisible();
  expect(screen.queryByText(/Sông Xanh/)).toBeNull();
  await user.type(screen.getByLabelText("Tìm doanh nghiệp"), "sông xanh");
  await user.click(await screen.findByRole("button", { name: "Xóa bộ lọc" }));
  expect(await screen.findByText(/Sông Xanh/)).toBeVisible();
  expect(router.state.location.search).toMatchObject({ view: "queue" });
}, 20000);

test("a case without documents offers no decision", async () => {
  mount("/admin/verifications/HS-0239");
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

test("suspending a workspace is recorded in the activity log", async () => {
  const user = userEvent.setup();
  mount("/admin/organizations");
  await user.click(await screen.findByRole("link", { name: /Lá Phong/ }, slow));
  await user.click(
    await screen.findByRole("button", { name: "Tạm ngưng workspace" }, slow),
  );
  await user.type(screen.getByLabelText("Lý do tạm ngưng"), "Nghi giả mạo");
  await user.click(
    screen.getByRole("button", { name: /Tạm ngưng workspace: .*Lá Phong/ }),
  );
  expect(
    screen.getByRole("button", { name: "Khôi phục workspace" }),
  ).toBeVisible();
  await user.click(screen.getByRole("link", { name: "Nhật ký hoạt động" }));
  await screen.findByRole("heading", { name: "Nhật ký hoạt động" }, slow);
  expect(screen.getByText("Nghi giả mạo")).toBeVisible();
}, 20000);

test("a plan needs a unique name, then can be created and edited", async () => {
  const user = userEvent.setup();
  mount("/admin/plans/new");
  await user.type(await screen.findByLabelText("Tên gói", {}, slow), "cơ bản");
  await user.type(screen.getByLabelText(/Giá mỗi tháng/), "150000");
  await user.type(screen.getByLabelText(/Số thành viên/), "0");
  await user.type(screen.getByLabelText(/Số dòng/), "50000");
  await user.click(screen.getByRole("button", { name: "Tạo gói" }));
  expect(await screen.findByText("Tên gói này đã có.")).toBeVisible();
  expect(screen.getByText("Nhập số từ 1 trở lên.")).toBeVisible();
  await user.clear(screen.getByLabelText("Tên gói"));
  await user.type(screen.getByLabelText("Tên gói"), "Khởi động");
  await user.clear(screen.getByLabelText(/Số thành viên/));
  await user.type(screen.getByLabelText(/Số thành viên/), "2");
  await user.click(screen.getByRole("button", { name: "Tạo gói" }));
  await user.click(
    await screen.findByRole("link", { name: "Khởi động" }, slow),
  );
  const seats = await screen.findByLabelText(/Số thành viên/, {}, slow);
  await user.clear(seats);
  await user.type(seats, "4");
  await user.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  expect(await screen.findByText("Số thành viên: 2 → 4")).toBeVisible();
}, 20000);

test("overview figures match the lists they open", async () => {
  mount("/admin");
  const card = await screen.findByRole(
    "link",
    { name: /^Hồ sơ chờ duyệt ?2$/ },
    slow,
  );
  expect(card).toHaveAttribute("href", expect.stringContaining("state=review"));
  expect(initialCases().filter((c) => stateOf(c) === "review")).toHaveLength(2);
}, 10000);

test("header search and notifications open the matching record", async () => {
  const user = userEvent.setup();
  const router = mount("/admin");
  await user.click(
    await screen.findByRole("button", { name: "Tìm kiếm" }, slow),
  );
  const search = screen.getByLabelText("Từ khóa");
  await user.type(search, "không có đâu");
  expect(screen.getByText(/Không có kết quả/)).toBeVisible();
  await user.clear(search);
  await user.type(search, "HS-0243");
  await user.click(
    within(screen.getByRole("dialog")).getByRole("link", { name: /Bắc Hà/ }),
  );
  await screen.findByRole("heading", { name: /Bắc Hà/ }, slow);
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.click(screen.getByRole("button", { name: /^Thông báo, 6 việc/ }));
  await user.click(
    within(screen.getByRole("dialog")).getByRole("link", { name: /Việt Tân/ }),
  );
  await screen.findByRole("heading", { name: /Việt Tân/ }, slow);
  expect(router.state.location.pathname).toBe("/admin/verifications/HS-0239");
  await user.click(screen.getByRole("button", { name: "Tài khoản" }));
  expect(screen.getByRole("link", { name: "Đăng xuất" })).toBeVisible();
}, 20000);
