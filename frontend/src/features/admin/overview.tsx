import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight } from "lucide-react";
import { isLate, stateOf } from "./cases";
import { PageTitle, Section } from "./parts";
import { format, formatTime, money } from "./shared";
import { useAdmin } from "./store";

const more =
  "flex items-center gap-1 text-sm font-medium text-primary hover:underline [&_svg]:size-4";

export function OverviewPage() {
  const { cases, organizations, plans, payments, log } = useAdmin();
  const count = (state: string) =>
    cases.filter((c) => stateOf(c) === state).length;
  const now = new Date();
  const month = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const received = payments
    .filter((p) => p.state === "paid" && p.at >= month)
    .reduce((sum, p) => sum + p.amount, 0);
  const figures = [
    ["Doanh nghiệp", format(organizations.length), "/admin/organizations", {}],
    [
      "Hồ sơ chờ duyệt",
      format(count("review")),
      "/admin/verifications",
      { view: "queue", state: "review" },
    ],
    [
      "Chờ hậu kiểm",
      format(count("pending")),
      "/admin/verifications",
      { view: "post-review", state: "pending" },
    ],
    [
      `Đã thu tháng ${now.getMonth() + 1}`,
      money(received),
      "/admin/payments",
      { state: "paid" },
    ],
  ] as const;
  const tasks = [
    ...cases.filter((c) => isLate(c)).map((c) => ["Quá hạn nộp giấy tờ", c]),
    ...cases
      .filter((c) => stateOf(c) === "flagged")
      .map((c) => ["Cần điều tra", c]),
    ...cases
      .filter((c) => stateOf(c) === "review")
      .map((c) => ["Chờ duyệt", c]),
    ...cases
      .filter((c) => stateOf(c) === "pending")
      .map((c) => ["Chờ hậu kiểm", c]),
  ] as [string, (typeof cases)[number]][];
  const pending = payments.filter((p) => p.state === "pending").length;
  const groups = [
    ...plans.map((p) => ({
      name: p.name,
      count: organizations.filter((o) => o.planId === p.id).length,
    })),
    {
      name: "Chưa chọn gói",
      count: organizations.filter((o) => !o.planId).length,
    },
  ];
  return (
    <>
      <PageTitle>Tổng quan</PageTitle>
      <div className="grid gap-4 @md/main:grid-cols-2 @4xl/main:grid-cols-4">
        {figures.map(([label, value, to, search]) => (
          <Link
            key={label}
            to={to}
            search={search}
            className="grid gap-2 rounded-xl border bg-card p-4 shadow-xs hover:border-primary sm:p-5"
          >
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className="text-2xl font-semibold tabular-nums">{value}</span>
          </Link>
        ))}
      </div>
      <div className="grid items-start gap-4 @4xl/main:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Section title="Cần xử lý">
          {tasks.length || pending ? (
            <ul className="-my-3 divide-y">
              {tasks.map(([label, item]) => (
                <li key={item.id}>
                  <Link
                    to="/admin/verifications/$caseId"
                    params={{ caseId: item.id }}
                    className="group flex items-center justify-between gap-4 py-3"
                  >
                    <span>
                      <span className="block font-medium text-primary group-hover:underline">
                        {item.declared.legalName}
                      </span>
                      <span className="text-muted-foreground">{label}</span>
                    </span>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
              {pending > 0 && (
                <li>
                  <Link
                    to="/admin/payments"
                    search={{ state: "pending" }}
                    className="group flex items-center justify-between gap-4 py-3"
                  >
                    <span>
                      <span className="block font-medium text-primary group-hover:underline">
                        {pending} khoản thanh toán
                      </span>
                      <span className="text-muted-foreground">
                        Chờ đối soát
                      </span>
                    </span>
                    <ChevronRight
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-muted-foreground">
              Không còn việc nào cần xử lý.
            </p>
          )}
        </Section>
        <div className="grid min-w-0 gap-4">
          <Section
            title="Doanh nghiệp theo gói"
            action={
              <Link to="/admin/plans" className={more}>
                Xem gói <ArrowRight aria-hidden="true" />
              </Link>
            }
          >
            <ul className="grid gap-4">
              {groups.map((group) => (
                <li key={group.name} className="grid gap-1.5">
                  <span className="flex justify-between">
                    {group.name}
                    <span className="font-medium tabular-nums">
                      {group.count}
                    </span>
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{
                        width: `${(100 * group.count) / (organizations.length || 1)}%`,
                      }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          </Section>
          <Section
            title="Hoạt động gần đây"
            action={
              <Link to="/admin/activity" className={more}>
                Xem nhật ký <ArrowRight aria-hidden="true" />
              </Link>
            }
          >
            <ul className="-my-3 divide-y">
              {log.slice(0, 5).map((entry) => (
                <li key={entry.key} className="py-3">
                  <p className="font-medium">{entry.title}</p>
                  <p>{entry.target}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.actor} · {formatTime(entry.at)}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </>
  );
}
