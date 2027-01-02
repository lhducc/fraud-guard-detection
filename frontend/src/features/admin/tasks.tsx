import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { isLate, stateOf, type VerificationCase } from "./cases";
import { useAdmin } from "./store";

export type Target = {
  title: string;
  note: string;
  to: string;
  search?: Record<string, string>;
};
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
export function TargetList({
  items,
  onOpen,
}: {
  items: Target[];
  onOpen?: () => void;
}) {
  return (
    <ul className="divide-y">
      {items.map(({ title, note, to, search }) => (
        <li key={to + note}>
          <Link
            to={to}
            search={search ?? {}}
            onClick={onOpen}
            className="group flex items-center justify-between gap-4 py-3"
          >
            <span className="min-w-0">
              <span className="block font-medium text-primary group-hover:underline">
                {title}
              </span>
              <span className="text-muted-foreground">{note}</span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
