export const risks = ["Cao", "Trung bình", "Thấp"] as const;
export const statuses = ["Chờ xử lý", "Đang xem xét", "Đã xác minh"] as const;
export const colors = ["#ef3f50", "#ff9815", "#368ce4"];
export const format = (n: number) => n.toLocaleString("vi-VN");
export const money = (n: number) => format(n) + " ₫";

const entries = [
  ["Minh Phát", 45, 0, 0, "14:32"],
  ["Hoàng Gia", 12.5, 1, 1, "13:20"],
  ["An Khang", 8.2, 2, 2, "11:05"],
  ["Tân Việt", 32, 0, 0, "09:45"],
  ["Đại Nam", 14, 1, 0, "16:24"],
  ["Thành Công", 7, 2, 1, "15:15"],
  ["Hải Đăng", 19, 1, 2, "12:40"],
  ["Minh Tâm", 23, 0, 1, "08:30"],
] as const;
export type Alert = {
  id: string;
  party: string;
  amount: number;
  risk: number;
  status: number;
  date: string;
};
export const periods = [12, 11, 10];
const totals = [12480, 9780, 8320, 6960];
const daily = [
  310, 375, 338, 410, 381, 449, 414, 510, 480, 526, 474, 586, 590, 672, 635,
  720, 681, 812, 754, 756, 909, 876, 990, 938, 1060, 995, 1110, 1078, 1190,
  1185, 1280,
];
function series(index: number) {
  const values = daily
    .slice(0, new Date(2026, 12 - index, 0).getDate())
    .map((n, i) => n * (1 + index * 0.045 * Math.sin(2 * i + index)));
  const sum = values.reduce((a, b) => a + b, 0);
  let subtotal = 0;
  const total = totals[index] ?? 0;
  return values.map((n) => {
    const before = Math.round(subtotal);
    subtotal += (n * total) / sum;
    return Math.round(subtotal) - before;
  });
}
// TODO(API): dashboard.overview - Load monthly totals, risk counts and daily comparisons per workspace
export function overview(slug: string, month: number) {
  if (!import.meta.env.DEV || slug !== "an-phat") return null;
  const index = periods.indexOf(month);
  const current = series(index),
    previous = series(index + 1);
  const counts = [
    [23, 48, 76],
    [18, 34, 62],
    [13, 30, 55],
  ][index]!;
  return {
    total: totals[index]!,
    counts,
    count: counts.reduce((a, b) => a + b, 0),
    amount: [325, 260, 212][index]! * 1e6,
    trend: current.map((value, i) => ({
      day: String(i + 1).padStart(2, "0") + "/" + month,
      current: value,
      previous: previous[i],
    })),
  };
}
// TODO(API): dashboard.alerts - Fetch recent alerts and their review status for the selected month
export function recent(slug: string, month: number): Alert[] {
  if (!import.meta.env.DEV || slug !== "an-phat") return [];
  const offset = periods.indexOf(month);
  return entries.map(([party, amount, risk, status, time], i) => ({
    party,
    amount: Math.round(amount * 1e6 * (1 - offset * 0.1)),
    risk,
    status,
    id: "GD-" + (1082 - i - offset * 150),
    date: 28 - Math.floor(i / 4) + "/" + month + " " + time,
  }));
}
