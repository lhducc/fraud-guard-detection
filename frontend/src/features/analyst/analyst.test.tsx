import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { analystRoute } from "@/routes/analyst";
import { accountRoutes } from "@/routes/home";
import { overview, periods } from "@/lib/transactions";
import {
  checkRows,
  parseAmount,
  parseCsv,
  parseDate,
  suggestMapping,
  toCsv,
} from "./csv";
import {
  initialAlerts,
  initialDatasets,
  initialRuns,
  monthly,
  usageOf,
} from "./records";

vi.mock("@/components/workspace/charts", () => ({
  Charts: ({ stats }: { stats: { total: number } }) => <p>{stats.total}</p>,
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
function mount(path: string) {
  vi.stubGlobal("scrollTo", vi.fn());
  const root = createRootRoute();
  const router = createRouter({
    routeTree: root.addChildren([...accountRoutes(root), analystRoute(root)]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
  return router;
}
const slow = { timeout: 5000 };
const file = (text: string, name = "mua-hang.csv") =>
  new File([text], name, { type: "text/csv" });

test("reads quoted cells, other separators and Vietnamese headings", () => {
  const table = parseCsv(
    '\uFEFFSố tiền;Đối tác;Ngày;Mã GD\r\n"1.250.000";"An; ""Khang""";01/12/2026;A1\r\n\r\n',
  );
  expect(table.rows).toEqual([
    ["1.250.000", 'An; "Khang"', "01/12/2026", "A1"],
  ]);
  const mapping = suggestMapping([
    "Số tiền",
    "Đối tác",
    "Ngày",
    "Mã giao dịch",
  ]);
  expect(mapping).toEqual({ amount: 0, party: 1, date: 2, id: 3 });
  expect(parseAmount("1.250.000 ₫")).toBe(1_250_000);
  expect(parseAmount("1,250,000.50")).toBe(1_250_000.5);
  expect(parseAmount("12 triệu")).toBeNaN();
  expect(parseDate("31/12/2026 08:30")).toBe("2026-12-31");
  expect(parseDate("31/02/2026")).toBeUndefined();
});
test("repeated codes are errors but possible double payments are kept", () => {
  const table = parseCsv(
    "Mã,Ngày,Đối tác,Số tiền\nA1,01/12/2026,An Khang,500000\nA2,01/12/2026,An Khang,500.000\nA1,02/12/2026,Minh Phát,10\nA4,,Minh Phát,x",
  );
  const result = checkRows(table, suggestMapping(table.header));
  expect(result.valid).toBe(2);
  expect(result.repeated).toBe(1);
  expect(result.errors.map((e) => [e.row, e.column])).toEqual([
    [4, "Mã"],
    [5, "Ngày"],
    [5, "Số tiền"],
  ]);
});
test("exported text cannot run as a spreadsheet formula", () => {
  expect(toCsv([["=1+1", 'a"b', -5]])).toBe('\uFEFF"\'=1+1","a""b","-5"');
});
test("usage, results and reports agree with the overview", () => {
  const datasets = initialDatasets();
  const runs = initialRuns(datasets);
  const alerts = initialAlerts();
  expect(usageOf(runs)).toEqual({ used: 34000, held: 0, left: 66000 });
  expect(new Set(alerts.map((a) => a.id)).size).toBe(alerts.length);
  for (const month of periods) {
    const report = monthly(month, alerts);
    const run = runs.find((r) => r.month === month)!;
    const stats = overview("an-phat", month)!;
    expect([report.examined, report.flagged]).toEqual([
      stats.total,
      stats.count,
    ]);
    expect([run.rows, run.flagged]).toEqual([stats.total, stats.count]);
    expect(report.confirmed.length + report.dismissed + report.open).toBe(
      report.flagged,
    );
  }
});

test("an uploaded file is mapped, checked, then holds usage while it runs", async () => {
  const user = userEvent.setup({ applyAccept: false });
  mount("/analyst/datasets/new");
  const input = await screen.findByLabelText("Tệp CSV", {}, slow);
  await user.upload(input, file("x", "mua-hang.xlsx"));
  expect(await screen.findByText(/Chưa đọc được tệp Excel/)).toBeVisible();
  await user.upload(
    input,
    file(
      "Mã,Ngày,Bên bán,Số tiền\nA1,01/12/2026,An Khang,500000\nA2,sai,Minh Phát,70000",
    ),
  );
  expect(await screen.findByText(/Còn thiếu cột cho: Đối tác/)).toBeVisible();
  await user.selectOptions(
    screen.getByLabelText("Đối tác hoặc người nhận"),
    "Bên bán",
  );
  expect(screen.getByText(/Ngày không đọc được/)).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Lưu 1 dòng hợp lệ" }));
  await user.click(
    await screen.findByRole("button", { name: "Phân tích 1 dòng" }, slow),
  );
  expect(await screen.findByText(/Đang xử lý 1 dòng/, {}, slow)).toBeVisible();
  expect(screen.getByText("34.001 / 100.000 dòng")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Hủy phân tích" }));
  await user.click(screen.getByRole("button", { name: /^Hủy phân tích: PT-/ }));
  expect(screen.getByText("34.000 / 100.000 dòng")).toBeVisible();
}, 20000);

test("a finding needs its grounds and then reaches the report", async () => {
  const user = userEvent.setup();
  mount("/analyst/alerts");
  await user.click(
    (await screen.findAllByRole("link", { name: "Minh Phát" }, slow))[0]!,
  );
  await screen.findByRole("heading", { name: "Minh Phát" }, slow);
  await user.click(
    screen.getByRole("button", { name: "Kết luận: đúng bất thường" }),
  );
  const confirm = screen.getByRole("button", {
    name: "Kết luận: đúng bất thường: GD-1082",
  });
  await user.click(confirm);
  expect(screen.getByRole("alert")).toHaveTextContent("Nhập căn cứ kết luận.");
  await user.type(
    screen.getByLabelText("Căn cứ kết luận"),
    "Không có hợp đồng",
  );
  await user.click(confirm);
  expect(screen.getByText("Không có hợp đồng")).toBeVisible();
  await user.click(screen.getByRole("link", { name: "Báo cáo" }));
  await user.click(
    await screen.findByRole("link", { name: "Tháng 12, 2026" }, slow),
  );
  await screen.findByRole("heading", { name: /Báo cáo tháng 12/ }, slow);
  expect(screen.getByText("Không có hợp đồng")).toBeVisible();
}, 20000);

test("signing in as an analyst opens an area without owner pages", async () => {
  const user = userEvent.setup();
  const router = mount("/login");
  await user.type(
    await screen.findByLabelText("Email", {}, slow),
    "minh@example.com",
  );
  await user.type(screen.getByLabelText("Mật khẩu"), "example1");
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
  await screen.findByRole("heading", { name: "Tổng quan" }, slow);
  expect(router.state.location.pathname).toBe("/analyst");
  const nav = within(
    screen.getByRole("navigation", { name: "Không gian phân tích" }),
  );
  expect(nav.getAllByRole("link").map((a) => a.textContent)).toEqual([
    "Tổng quan",
    "Dữ liệu",
    "Phân tích",
    "Điều tra",
    "Báo cáo",
  ]);
}, 20000);
test("production redirects direct analyst access", async () => {
  vi.stubEnv("DEV", false);
  const router = mount("/analyst/alerts");
  expect(await screen.findByLabelText("Email", {}, slow)).toBeVisible();
  expect(router.state.location.pathname).toBe("/login");
});
