import { Link, useParams } from "@tanstack/react-router";
import { TableCell, TableRow } from "@/components/ui/table";
import { stateOf } from "./cases";
import {
  organizationActions,
  paymentStates,
  workspaceState,
  type OrganizationAction,
} from "./platform";
import { useAdmin } from "./store";
import {
  BackLink,
  Decision,
  EmptyList,
  Facts,
  FilterBar,
  History,
  ListTable,
  Missing,
  PageTitle,
  rowLink,
  rowStyle,
  Section,
  useFilters,
  Status,
} from "@/components/workspace/parts";
import { format, formatDate, money } from "@/lib/format";
import { StateBadge } from "./state-badge";

const textLink = "text-primary hover:underline";

export function OrganizationListPage() {
  const { organizations, plans, cases } = useAdmin();
  const filters = useFilters("/admin/organizations");
  const inState = (state?: string) =>
    organizations.filter(
      (o) => !state || o.suspended === (state === "suspended"),
    );
  const rows = inState(filters.state)
    .filter((o) => filters.matches(o.name, o.tax, o.slug, o.contact.email))
    .sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <PageTitle>Doanh nghiệp</PageTitle>
      <FilterBar
        filters={filters}
        label="Tìm doanh nghiệp"
        placeholder="Tên, mã số thuế, địa chỉ hoặc email"
        options={[
          { label: "Tất cả", count: organizations.length },
          {
            value: "active",
            label: "Đang hoạt động",
            count: inState("active").length,
          },
          {
            value: "suspended",
            label: "Tạm ngưng",
            count: inState("suspended").length,
          },
        ]}
      />
      {rows.length ? (
        <ListTable
          columns={["Doanh nghiệp", "Gói", "Xác minh", "Workspace", "Ngày tạo"]}
        >
          {rows.map((org) => {
            const item = cases.find((c) => c.slug === org.slug);
            return (
              <TableRow key={org.slug} className={rowStyle}>
                <TableCell className="whitespace-normal">
                  <Link
                    to="/admin/organizations/$slug"
                    params={{ slug: org.slug }}
                    className={rowLink}
                  >
                    {org.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {org.slug}.fraudguard.top · MST {org.tax}
                  </p>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  <span className="md:hidden">Gói: </span>
                  {plans.find((p) => p.id === org.planId)?.name ?? "Chưa chọn"}
                </TableCell>
                <TableCell>
                  <span className="mr-2 text-muted-foreground md:hidden">
                    Xác minh:
                  </span>
                  {item && <StateBadge state={stateOf(item)} />}
                </TableCell>
                <TableCell>
                  <span className="mr-2 text-muted-foreground md:hidden">
                    Workspace:
                  </span>
                  <Status {...workspaceState(org)} />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  <span className="md:hidden">Tạo ngày </span>
                  {formatDate(org.createdAt)}
                </TableCell>
              </TableRow>
            );
          })}
        </ListTable>
      ) : (
        <EmptyList
          filtered={organizations.length > 0}
          clear={() => filters.update({ q: "", state: undefined })}
        >
          Chưa có doanh nghiệp nào.
        </EmptyList>
      )}
    </>
  );
}

export function OrganizationPage() {
  const { slug } = useParams({ strict: false }) as { slug?: string };
  const { organizations, plans, cases, payments, submitOrganization } =
    useAdmin();
  const org = organizations.find((o) => o.slug === slug);
  if (!org)
    return (
      <Missing to="/admin/organizations" back="Doanh nghiệp">
        Không tìm thấy doanh nghiệp
      </Missing>
    );
  const plan = plans.find((p) => p.id === org.planId);
  const item = cases.find((c) => c.slug === org.slug);
  const paid = payments.filter((p) => p.slug === org.slug);
  const action: OrganizationAction = org.suspended ? "restore" : "suspend";
  return (
    <>
      <BackLink to="/admin/organizations">Doanh nghiệp</BackLink>
      <div className="grid gap-2">
        <PageTitle>{org.name}</PageTitle>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          <Status {...workspaceState(org)} />
          <span>
            {org.slug}.fraudguard.top · MST {org.tax}
          </span>
        </div>
      </div>
      <div className="grid items-start gap-4 @4xl/main:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-4">
          <Section title="Gói và mức sử dụng">
            <Facts
              items={[
                [
                  "Gói",
                  plan ? (
                    <Link
                      to="/admin/plans/$planId"
                      params={{ planId: plan.id }}
                      className={textLink}
                    >
                      {plan.name}
                    </Link>
                  ) : (
                    "Chưa chọn"
                  ),
                ],
                [
                  "Thành viên",
                  format(org.members) +
                    (plan ? ` / ${format(plan.seats)}` : ""),
                ],
                [
                  "Dòng dữ liệu",
                  format(org.rowsUsed) +
                    (plan ? ` / ${format(plan.rows)}` : ""),
                ],
              ]}
            />
            {plan && (
              <progress
                className="mt-5 h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
                value={org.rowsUsed}
                max={plan.rows}
                aria-label="Dòng dữ liệu đã dùng"
              />
            )}
          </Section>
          <Section title="Chủ doanh nghiệp">
            <Facts
              items={[
                ["Họ và tên", org.contact.name],
                ["Tên đăng nhập", `admin@${org.slug}.fg`],
                ["Email liên hệ", org.contact.email],
              ]}
            />
          </Section>
          <Section title="Thanh toán">
            {paid.length ? (
              <ul className="-my-3 divide-y">
                {paid.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
                  >
                    <div>
                      <p className="font-medium tabular-nums">
                        {money(p.amount)}
                      </p>
                      <p className="text-muted-foreground">
                        {p.id} · {formatDate(p.at)}
                      </p>
                    </div>
                    <Status {...paymentStates[p.state]} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                Chưa có khoản thanh toán nào.
              </p>
            )}
          </Section>
        </div>
        <div className="grid min-w-0 gap-4">
          <Decision
            key={org.slug}
            title="Quản lý workspace"
            target={org.name}
            choices={[{ name: action, ...organizationActions[action] }]}
            submit={(name, reason) =>
              submitOrganization(org.slug, name, reason)
            }
          />
          {item && (
            <Section title="Xác minh">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StateBadge state={stateOf(item)} />
                <Link
                  to="/admin/verifications/$caseId"
                  params={{ caseId: item.id }}
                  className={"font-medium " + textLink}
                >
                  Xem hồ sơ {item.id}
                </Link>
              </div>
            </Section>
          )}
          <History events={org.events} />
        </div>
      </div>
    </>
  );
}
