import type { VerificationCase } from "./cases";
import { adminActor } from "./actors";
import { day } from "@/lib/format";
import { type Choice, type Event } from "@/components/workspace/parts";

export type Plan = {
  id: string;
  name: string;
  /** VND for one month. */
  price: number;
  seats: number;
  rows: number;
  selling: boolean;
  events: Event[];
};
export type PlanValues = Pick<Plan, "name" | "price" | "seats" | "rows">;
export type Organization = {
  slug: string;
  name: string;
  tax: string;
  contact: { name: string; email: string };
  suspended: boolean;
  planId?: string;
  members: number;
  rowsUsed: number;
  createdAt: number;
  events: Event[];
};
export type PaymentState = "paid" | "pending" | "failed";
export type Payment = {
  id: string;
  slug: string;
  planId: string;
  amount: number;
  at: number;
  state: PaymentState;
};
export const paymentStates: Record<
  PaymentState,
  { label: string; dot: string }
> = {
  paid: { label: "Đã thanh toán", dot: "bg-[#0ab367]" },
  pending: { label: "Chờ đối soát", dot: "bg-[#ff9c06]" },
  failed: { label: "Thất bại", dot: "bg-[#ee2338]" },
};
export const workspaceState = (org: Organization) =>
  org.suspended
    ? { label: "Tạm ngưng", dot: "bg-[#ee2338]" }
    : { label: "Đang hoạt động", dot: "bg-[#0ab367]" };

export const organizationActions = {
  suspend: {
    label: "Tạm ngưng workspace",
    event: "Tạm ngưng workspace",
    field: "Lý do tạm ngưng",
    required: true,
    shared: true,
    danger: true,
  },
  restore: {
    label: "Khôi phục workspace",
    event: "Khôi phục workspace",
    field: "Lý do khôi phục",
    required: true,
    shared: true,
  },
} satisfies Record<string, Choice>;
export type OrganizationAction = keyof typeof organizationActions;
export const planActions = {
  stop: {
    label: "Ngừng bán",
    event: "Ngừng bán gói",
    field: "Lý do ngừng bán",
    required: true,
    danger: true,
  },
  sell: {
    label: "Mở bán lại",
    event: "Mở bán lại gói",
    field: "Ghi chú (không bắt buộc)",
    required: false,
  },
} satisfies Record<string, Choice>;
export type PlanAction = keyof typeof planActions;

export const record = (title: string, reason = ""): Event => ({
  at: Date.now(),
  actor: adminActor,
  title,
  reason: reason.trim() || undefined,
});
const fields: [keyof PlanValues, string][] = [
  ["name", "Tên"],
  ["price", "Giá"],
  ["seats", "Số thành viên"],
  ["rows", "Số dòng"],
];
/** Describes an edit as old and new values, so the log can explain it. */
export function describeChange(before: PlanValues, after: PlanValues) {
  const text = (value: string | number) => value.toLocaleString("vi-VN");
  return fields
    .filter(([key]) => before[key] !== after[key])
    .map(
      ([key, label]) => `${label}: ${text(before[key])} → ${text(after[key])}`,
    )
    .join("; ");
}

// TODO(API): plans.list - Load service plans with limits, prices and change history
export const initialPlans = (now = Date.now()): Plan[] => {
  if (!import.meta.env.DEV) return [];
  const created = [
    { at: now - 90 * day, actor: adminActor, title: "Tạo gói dịch vụ" },
  ];
  const plan = (
    id: string,
    name: string,
    price: number,
    seats: number,
    rows: number,
  ): Plan => ({
    id,
    name,
    price,
    seats,
    rows,
    selling: true,
    events: created,
  });
  return [
    plan("co-ban", "Cơ bản", 300_000, 3, 100_000),
    plan("tang-truong", "Tăng trưởng", 900_000, 10, 500_000),
    plan("mo-rong", "Mở rộng", 2_400_000, 30, 2_000_000),
  ];
};

const usage: Record<string, [string | undefined, number, number]> = {
  "song-xanh": [undefined, 1, 0],
  "moc-lan": [undefined, 1, 0],
  "bac-ha": ["co-ban", 2, 12_400],
  "viet-tan": [undefined, 1, 0],
  "la-phong": ["tang-truong", 6, 184_000],
  "tam-sang": ["co-ban", 3, 91_500],
  "hoa-binh-minh": ["co-ban", 2, 38_200],
  "banh-moc-lan": ["mo-rong", 14, 1_260_000],
};
// TODO(API): organizations.search - List workspaces for administrators without customer transactions
export const initialOrganizations = (
  cases: VerificationCase[],
): Organization[] =>
  import.meta.env.DEV
    ? cases.map((item) => {
        const [planId, members, rowsUsed] = usage[item.slug] ?? [
          undefined,
          1,
          0,
        ];
        const first = item.events[item.events.length - 1]!;
        return {
          slug: item.slug,
          name: item.declared.legalName,
          tax: item.tax,
          contact: {
            name: item.applicant.name,
            email: item.applicant.email,
          },
          suspended: false,
          planId,
          members,
          rowsUsed,
          createdAt: first.at,
          events: [],
        };
      })
    : [];

// TODO(API): payments.list - Load subscription payments and their reconciliation state
export const initialPayments = (now = Date.now()): Payment[] =>
  import.meta.env.DEV
    ? (
        [
          ["TT-1059", "la-phong", "tang-truong", 900_000, 0.8, "paid"],
          ["TT-1058", "bac-ha", "co-ban", 300_000, 1.6, "pending"],
          ["TT-1057", "tam-sang", "co-ban", 300_000, 4.5, "paid"],
          ["TT-1056", "tam-sang", "co-ban", 300_000, 4.6, "failed"],
          ["TT-1052", "hoa-binh-minh", "co-ban", 300_000, 7.5, "paid"],
          ["TT-1047", "banh-moc-lan", "mo-rong", 2_400_000, 8, "paid"],
          ["TT-1021", "banh-moc-lan", "mo-rong", 2_400_000, 37, "paid"],
        ] as const
      ).map(([id, slug, planId, amount, ago, state]) => ({
        id,
        slug,
        planId,
        amount,
        at: now - ago * day,
        state,
      }))
    : [];
