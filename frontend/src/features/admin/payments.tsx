import { Link } from "@tanstack/react-router";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  EmptyList,
  FilterBar,
  ListTable,
  PageTitle,
  rowLink,
  rowStyle,
  useFilters,
} from "./parts";
import { paymentStates, type PaymentState } from "./platform";
import { formatTime, money } from "./shared";
import { Status } from "./state-badge";
import { useAdmin } from "./store";

export function PaymentListPage() {
  const { payments, organizations, plans } = useAdmin();
  const filters = useFilters("/admin/payments");
  const named = payments.map((p) => ({
    ...p,
    organization: organizations.find((o) => o.slug === p.slug)?.name ?? p.slug,
    plan: plans.find((plan) => plan.id === p.planId)?.name ?? "",
  }));
  const rows = named.filter(
    (p) =>
      (!filters.state || p.state === filters.state) &&
      filters.matches(p.id, p.organization, p.slug),
  );
  const paid = rows.filter((p) => p.state === "paid");
  return (
    <>
      <PageTitle>Thanh toán</PageTitle>
      <FilterBar
        filters={filters}
        label="Tìm thanh toán"
        placeholder="Mã thanh toán hoặc doanh nghiệp"
        options={[
          { label: "Tất cả", count: payments.length },
          ...(Object.keys(paymentStates) as PaymentState[]).map((state) => ({
            value: state,
            label: paymentStates[state].label,
            count: payments.filter((p) => p.state === state).length,
          })),
        ]}
      />
      {rows.length ? (
        <>
          <ListTable
            columns={[
              "Doanh nghiệp",
              "Gói",
              "Số tiền",
              "Trạng thái",
              "Thời gian",
            ]}
          >
            {rows.map((p) => (
              <TableRow key={p.id} className={rowStyle}>
                <TableCell className="whitespace-normal">
                  <Link
                    to="/admin/organizations/$slug"
                    params={{ slug: p.slug }}
                    className={rowLink}
                  >
                    {p.organization}
                  </Link>
                  <p className="text-xs text-muted-foreground">{p.id}</p>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  <span className="md:hidden">Gói: </span>
                  {p.plan}
                </TableCell>
                <TableCell className="font-medium">{money(p.amount)}</TableCell>
                <TableCell>
                  <Status {...paymentStates[p.state]} />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatTime(p.at)}
                </TableCell>
              </TableRow>
            ))}
          </ListTable>
          <p className="text-sm text-muted-foreground">
            Đã thu trong danh sách này:{" "}
            <span className="font-medium text-foreground tabular-nums">
              {money(paid.reduce((sum, p) => sum + p.amount, 0))}
            </span>
          </p>
        </>
      ) : (
        <EmptyList
          filtered={payments.length > 0}
          clear={() => filters.update({ q: "", state: undefined })}
        >
          Chưa có khoản thanh toán nào.
        </EmptyList>
      )}
    </>
  );
}
