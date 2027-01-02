import type { Target } from "@/components/workspace/target-list";
import { isLate, stateOf, type VerificationCase } from "./cases";
import { useAdmin } from "./store";

/** Everything waiting for an administrator, most urgent first. */
export function useTasks(): Target[] {
  const { cases, payments } = useAdmin();
  const groups: [string, (item: VerificationCase) => boolean][] = [
    ["Quá hạn nộp giấy tờ", (c) => isLate(c)],
    ["Cần điều tra", (c) => stateOf(c) === "flagged"],
    ["Chờ duyệt", (c) => stateOf(c) === "review"],
    ["Chờ hậu kiểm", (c) => stateOf(c) === "pending"],
  ];
  const tasks: Target[] = groups.flatMap(([note, matches]) =>
    cases.filter(matches).map((c) => ({
      title: c.declared.legalName,
      note,
      to: "/admin/verifications/" + c.id,
    })),
  );
  const pending = payments.filter((p) => p.state === "pending").length;
  if (pending)
    tasks.push({
      title: pending + " khoản thanh toán",
      note: "Chờ đối soát",
      to: "/admin/payments",
      search: { state: "pending" },
    });
  return tasks;
}
/** Everything an administrator can look up. Never customer transactions. */
export function useSearchItems(): (Target & { text: string })[] {
  const { organizations, cases, plans, payments } = useAdmin();
  const nameOf = (slug: string) =>
    organizations.find((o) => o.slug === slug)?.name ?? slug;
  return [
    ...organizations.map((o) => ({
      title: o.name,
      note: `Doanh nghiệp · ${o.slug}.fraudguard.top`,
      to: "/admin/organizations/" + o.slug,
      text: [o.name, o.slug, o.tax, o.contact.email].join(" "),
    })),
    ...cases.map((c) => ({
      title: c.declared.legalName,
      note: "Hồ sơ xác minh " + c.id,
      to: "/admin/verifications/" + c.id,
      text: [c.id, c.declared.legalName, c.tax].join(" "),
    })),
    ...plans.map((p) => ({
      title: "Gói " + p.name,
      note: "Gói dịch vụ",
      to: "/admin/plans/" + p.id,
      text: "Gói " + p.name,
    })),
    ...payments.map((p) => ({
      title: p.id,
      note: "Thanh toán · " + nameOf(p.slug),
      to: "/admin/payments",
      search: { q: p.id },
      text: p.id,
    })),
  ];
}
