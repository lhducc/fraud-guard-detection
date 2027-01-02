export const statuses = ["Chờ xử lý", "Đang xem xét", "Đã xác minh"] as const;
export const format = (n: number) => n.toLocaleString("vi-VN");
export const money = (n: number) => format(n) + " ₫";

const entries = [
  ["Minh Phát", 45, 0, "14:32"],
  ["Hoàng Gia", 12.5, 1, "13:20"],
  ["An Khang", 8.2, 2, "11:05"],
  ["Tân Việt", 32, 0, "09:45"],
  ["Đại Nam", 14, 0, "16:24"],
  ["Thành Công", 7, 1, "15:15"],
  ["Hải Đăng", 19, 2, "12:40"],
  ["Minh Tâm", 23, 1, "08:30"],
] as const;
export type Alert = {
  id: string;
  party: string;
  amount: number;
  status: number;
  date: string;
};
export const periods = [12, 11, 10];
// Sample number of transactions flagged as anomalous each month.
const flagged = [147, 114, 98];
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
// TODO(API): dashboard.overview - Load monthly totals, flagged counts and daily comparisons per workspace
export function overview(slug: string, month: number) {
  if (!import.meta.env.DEV || slug !== "an-phat") return null;
  const index = periods.indexOf(month);
  const current = series(index),
    previous = series(index + 1);
  const alerts = recent(slug, month);
  return {
    total: totals[index]!,
    count: alerts.length,
    amount: alerts.reduce((sum, alert) => sum + alert.amount, 0),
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
  const pad = (n: number) => String(n).padStart(2, "0");
  // Flagged transactions after the fixed entries, spread across the month.
  const rest = flagged[offset]! - entries.length;
  const perDay = rest / 26;
  const older = Array.from({ length: rest }, (_, i) => {
    const daysBack = Math.floor(i / perDay);
    const minutes =
      1050 - (i - Math.ceil(daysBack * perDay)) * 75 - ((i * 17) % 40);
    return {
      party: entries[(i * 3) % entries.length]![0],
      amount: 2 + ((i * 97) % 230) / 10,
      status: [2, 1, 2, 2, 0][i % 5]!,
      day: 26 - daysBack,
      time: pad(Math.floor(minutes / 60)) + ":" + pad(minutes % 60),
    };
  });
  const latest = entries.map(([party, amount, status, time], i) => ({
    party,
    amount,
    status,
    day: 28 - Math.floor(i / 4),
    time,
  }));
  return [...latest, ...older].map(({ day, time, amount, ...alert }, i) => ({
    ...alert,
    amount: Math.round(amount * 1e6 * (1 - offset * 0.1)),
    id: "GD-" + (1082 - i - offset * 150),
    date: pad(day) + "/" + month + " " + time,
  }));
}
