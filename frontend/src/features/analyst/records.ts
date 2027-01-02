import type { Choice, Event } from "@/components/workspace/parts";
import { money } from "@/lib/format";
import { overview, periods, recent, statuses } from "@/lib/transactions";
import { memberships, type Workspace } from "@/lib/workspace";
import type { RowError } from "./csv";

export const year = 2026;
// TODO(API): analyst.profile - Load the signed-in analyst and their workspace
export const analyst: {
  name: string;
  initials: string;
  workspace?: Workspace;
} = { name: "Minh Anh", initials: "MA", workspace: memberships[0] };
const slug = analyst.workspace?.slug ?? "";
const system = "Hệ thống";

export const sources = [
  "Giao dịch",
  "Doanh thu",
  "Mua hàng",
  "Chi phí nhân viên",
  "Chi phí vận hành",
] as const;
export type Source = (typeof sources)[number];
export type Dataset = {
  id: string;
  name: string;
  source: Source;
  note: string;
  at: number;
  by: string;
  valid: number;
  errors: RowError[];
  /** File text, kept to recognize a repeated upload. */
  content?: string;
};
export type RunState = "processing" | "done" | "failed" | "cancelled";
export type Run = {
  id: string;
  datasetId: string;
  purpose: string;
  rows: number;
  state: RunState;
  flagged: number;
  /** Report month these transactions belong to. */
  month?: number;
  events: Event[];
};
export const runStates: Record<RunState, { label: string; dot: string }> = {
  processing: { label: "Đang xử lý", dot: "bg-[#1689fd]" },
  done: { label: "Hoàn tất", dot: "bg-[#0ab367]" },
  failed: { label: "Thất bại", dot: "bg-[#ee2338]" },
  cancelled: { label: "Đã hủy", dot: "bg-[#8494a9]" },
};
/** The latest run decides what a dataset is waiting for. */
export function datasetState(dataset: Dataset, runs: Run[]) {
  const run = runs.find((r) => r.datasetId === dataset.id);
  if (run?.state === "done")
    return { state: "done", label: "Đã phân tích", dot: "bg-[#0ab367]" };
  if (run?.state === "processing")
    return {
      state: "processing",
      label: "Đang phân tích",
      dot: "bg-[#1689fd]",
    };
  return { state: "ready", label: "Chưa phân tích", dot: "bg-[#ff9c06]" };
}
/** A dataset already running or finished is never charged again. */
export const canRun = (dataset: Dataset, runs: Run[]) =>
  dataset.valid > 0 && datasetState(dataset, runs).state === "ready";

export type Finding = "anomaly" | "false-alarm";
export const findings: Record<Finding, string> = {
  anomaly: "Đúng bất thường",
  "false-alarm": "Báo nhầm",
};
export type Alert = {
  id: string;
  party: string;
  amount: number;
  date: string;
  month: number;
  status: number;
  finding?: Finding;
  evidence: {
    title: string;
    facts: [label: string, value: string][];
  };
  events: Event[];
};
const statusDots = ["bg-[#ff9c06]", "bg-[#1689fd]", "bg-[#0ab367]"];
export const alertState = ({
  status,
  finding,
}: Pick<Alert, "status" | "finding">) => ({
  label: finding ? findings[finding] : statuses[status]!,
  dot: finding === "false-alarm" ? "bg-[#8494a9]" : statusDots[status]!,
});
export const alertFilters: [string, string, (a: Alert) => boolean][] = [
  ["waiting", statuses[0], (a) => a.status === 0],
  ["reviewing", statuses[1], (a) => a.status === 1],
  ["anomaly", findings.anomaly, (a) => a.finding === "anomaly"],
  ["false-alarm", findings["false-alarm"], (a) => a.finding === "false-alarm"],
];

type AlertAction = Choice & { apply: Partial<Alert> };
const alertActions = {
  start: {
    label: "Bắt đầu xem xét",
    event: "Bắt đầu xem xét",
    field: "Ghi chú (không bắt buộc)",
    required: false,
    apply: { status: 1 },
  },
  anomaly: {
    label: "Kết luận: đúng bất thường",
    event: "Kết luận đúng bất thường",
    field: "Căn cứ kết luận",
    required: true,
    apply: { status: 2, finding: "anomaly" },
  },
  dismiss: {
    label: "Kết luận: báo nhầm",
    event: "Kết luận báo nhầm",
    field: "Căn cứ kết luận",
    required: true,
    apply: { status: 2, finding: "false-alarm" },
  },
  note: {
    label: "Thêm ghi chú",
    event: "Thêm ghi chú",
    field: "Nội dung ghi chú",
    required: true,
    apply: {},
  },
  reopen: {
    label: "Xem xét lại",
    event: "Mở lại để xem xét",
    field: "Lý do xem xét lại",
    required: true,
    apply: { status: 1, finding: undefined },
  },
} satisfies Record<string, AlertAction>;
export type AlertActionName = keyof typeof alertActions;
const byStatus: AlertActionName[][] = [
  ["start", "anomaly", "dismiss", "note"],
  ["anomaly", "dismiss", "note"],
  ["reopen", "note"],
];
export const choicesFor = (alert: Alert) =>
  byStatus[alert.status]!.map((name) => ({
    name,
    ...(alertActions[name] as AlertAction),
  }));
export const record = (
  title: string,
  reason = "",
  by = analyst.name,
): Event => ({
  at: Date.now(),
  actor: by,
  title,
  reason: reason.trim() || undefined,
});
export function decideAlert(
  alert: Alert,
  name: AlertActionName,
  reason: string,
): Alert {
  const action: AlertAction = alertActions[name];
  return {
    ...alert,
    ...action.apply,
    events: [record(action.event, reason), ...alert.events],
  };
}

const at = (y: number, m: number, d: number, h: number, min: number) =>
  new Date(y, m - 1, d, h, min).getTime();
const hour = 3_600_000;
// TODO(API): alerts.search - Load flagged transactions with measured evidence and review history
export function initialAlerts(): Alert[] {
  return periods.flatMap((month) =>
    recent(slug, month).map((item, i) => {
      const [dayMonth = "", time = ""] = item.date.split(" ");
      const [h = 0, min = 0] = time.split(":").map(Number);
      const paid = at(year, month, parseInt(dayMonth), h, min);
      const earlier = new Date(paid - 2 * hour).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const evidence: Alert["evidence"] = [
        {
          title: "Số tiền cao hơn mức thường gặp với đối tác này",
          facts: [
            ["Khoản này", money(item.amount)],
            [
              "Trung bình 6 tháng trước",
              money(Math.round(item.amount / (3 + (i % 4)) / 1e5) * 1e5),
            ],
          ] as [string, string][],
        },
        {
          title: "Tiền được chuyển tới tài khoản chưa từng dùng",
          facts: [
            ["Tài khoản nhận", "•••• " + (4210 + i * 7)],
            ["Tài khoản thường dùng", "•••• " + (1180 + (i % 8) * 13)],
          ] as [string, string][],
        },
        {
          title: "Có hai khoản giống nhau trong cùng ngày",
          facts: [
            ["Khoản này", `${money(item.amount)} lúc ${time}`],
            ["Khoản trước đó", `${money(item.amount)} lúc ${earlier}`],
          ] as [string, string][],
        },
      ][i % 3]!;
      const finding: Finding | undefined =
        item.status === 2
          ? i % 4 === 2
            ? "false-alarm"
            : "anomaly"
          : undefined;
      const events: Event[] = [
        { at: paid + 4 * hour, actor: system, title: "Phát hiện bất thường" },
      ];
      if (item.status)
        events.unshift({
          at: paid + 20 * hour,
          actor: "Lan Chi",
          title: alertActions.start.event,
        });
      if (finding)
        events.unshift({
          at: paid + 26 * hour,
          actor: "Lan Chi",
          title:
            finding === "anomaly"
              ? alertActions.anomaly.event
              : alertActions.dismiss.event,
          reason:
            finding === "anomaly"
              ? "Chứng từ gốc không khớp với khoản đã chuyển."
              : "Đã đối chiếu hợp đồng và hóa đơn, khoản này hợp lệ.",
        });
      return { ...item, month, finding, evidence, events };
    }),
  );
}

const sampleErrors: RowError[] = [
  38, 112, 209, 377, 540, 618, 795, 902, 1044, 1188, 1301, 1466, 1620, 1803,
].map((row, i) => ({
  row,
  ...[
    { column: "Ngày", message: "Ngày không đọc được. Dùng dạng 31/12/2026." },
    { column: "Số tiền", message: "Ô này đang trống." },
  ][i % 2]!,
}));
// TODO(API): datasets.search - List uploaded files with validation results for this workspace
export function initialDatasets(): Dataset[] {
  if (!import.meta.env.DEV) return [];
  const file = (
    id: string,
    name: string,
    source: Source,
    valid: number,
    time: number,
    errors: RowError[] = [],
  ): Dataset => ({
    id,
    name,
    source,
    note: "",
    at: time,
    by: "Minh Anh",
    valid,
    errors,
  });
  const monthly = periods.map((month, i) =>
    file(
      "DL-" + String(12 - i * 2).padStart(3, "0"),
      `giao-dich-thang-${month}.csv`,
      "Giao dịch",
      overview(slug, month)?.total ?? 0,
      at(year, month + 1, 1, 8, 10),
    ),
  );
  return [
    file(
      "DL-014",
      "doanh-thu-thang-12.csv",
      "Doanh thu",
      1860,
      at(2027, 1, 2, 8, 20),
      sampleErrors,
    ),
    file(
      "DL-013",
      "mua-hang-thang-12.csv",
      "Mua hàng",
      2150,
      at(2027, 1, 1, 9, 5),
    ),
    file(
      "DL-011",
      "chi-phi-nhan-vien-quy-4.csv",
      "Chi phí nhân viên",
      3420,
      at(2026, 12, 30, 15, 40),
    ),
    ...monthly,
  ].sort((a, b) => b.at - a.at);
}
// TODO(API): analyses.list - Load analysis runs with progress, results and settled usage
export function initialRuns(datasets: Dataset[]): Run[] {
  const done = datasets.filter((d) => d.id !== "DL-014");
  return done.map((dataset, i) => {
    const month = periods.find((m) =>
      dataset.name.endsWith(`giao-dich-thang-${m}.csv`),
    );
    const failed = dataset.id === "DL-013";
    return {
      id: "PT-" + (105 - i),
      datasetId: dataset.id,
      purpose: month
        ? `Rà soát giao dịch tháng ${month}/${year}`
        : failed
          ? "Kiểm tra các khoản mua hàng cuối năm"
          : "Rà soát chi phí nhân viên quý 4",
      rows: dataset.valid,
      state: failed ? "failed" : "done",
      flagged: month ? recent(slug, month).length : 0,
      month,
      events: [
        failed
          ? {
              at: dataset.at + hour / 4,
              actor: system,
              title: "Phân tích thất bại",
              reason: "Quá trình xử lý bị gián đoạn. Không dòng nào bị tính.",
            }
          : {
              at: dataset.at + hour / 4,
              actor: system,
              title: "Phân tích hoàn tất",
            },
        {
          at: dataset.at + hour / 10,
          actor: "Minh Anh",
          title: "Chạy phân tích",
        },
      ],
    };
  });
}
// TODO(API): usage.current - Load the workspace's shared allowance and reserved rows
export const allowance = import.meta.env.DEV ? 100_000 : 0;
/** Finished rows are charged. Running rows are held until they settle. */
export function usageOf(runs: Run[]) {
  const rows = (state: RunState) =>
    runs.filter((r) => r.state === state).reduce((sum, r) => sum + r.rows, 0);
  const used = rows("done"),
    held = rows("processing");
  return { used, held, left: Math.max(0, allowance - used - held) };
}
export function monthly(month: number, alerts: Alert[]) {
  const rows = alerts.filter((a) => a.month === month);
  const confirmed = rows.filter((a) => a.finding === "anomaly");
  return {
    month,
    examined: overview(slug, month)?.total ?? 0,
    flagged: rows.length,
    confirmed,
    dismissed: rows.filter((a) => a.finding === "false-alarm").length,
    open: rows.filter((a) => !a.finding).length,
    value: confirmed.reduce((sum, a) => sum + a.amount, 0),
  };
}
export const statsOf = (month: number) => overview(slug, month);
