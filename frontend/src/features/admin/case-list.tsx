import { Link, useSearch } from "@tanstack/react-router";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  isLate,
  outcomes,
  stateOf,
  states,
  timing,
  viewOf,
  views,
  type VerificationCase,
  type View,
} from "./cases";
import { useAdmin } from "./store";
import {
  EmptyList,
  FilterBar,
  ListTable,
  PageTitle,
  rowLink,
  rowStyle,
  useFilters,
} from "@/components/workspace/parts";
import { StateBadge } from "./state-badge";

/** Late cases first, then the ones waiting longest. */
const byUrgency = (a: VerificationCase, b: VerificationCase) =>
  Number(isLate(b)) - Number(isLate(a)) ||
  (a.events[0]?.at ?? 0) - (b.events[0]?.at ?? 0);
const byNewest = (a: VerificationCase, b: VerificationCase) =>
  (b.events[0]?.at ?? 0) - (a.events[0]?.at ?? 0);

export function CaseListPage() {
  const { view = "queue" } = useSearch({ strict: false }) as { view?: View };
  // A new view starts with its own empty search field.
  return <CaseList key={view} view={view} />;
}
function CaseList({ view }: { view: View }) {
  const { cases } = useAdmin();
  const filters = useFilters("/admin/verifications", { view });
  const { title, empty, states: options } = views[view];
  const inView = cases.filter((c) => viewOf(c) === view);
  const rows = inView
    .filter(
      (c) =>
        (!filters.state || stateOf(c) === filters.state) &&
        filters.matches(c.declared.legalName, c.tax, c.id, c.slug),
    )
    .sort(view === "resolved" ? byNewest : byUrgency);
  return (
    <>
      <PageTitle>{title}</PageTitle>
      <FilterBar
        filters={filters}
        label="Tìm doanh nghiệp"
        placeholder="Tên, mã số thuế hoặc mã hồ sơ"
        options={[
          { label: "Tất cả", count: inView.length },
          ...options.map((state) => ({
            value: state,
            label: states[state].label,
            count: inView.filter((c) => stateOf(c) === state).length,
          })),
        ]}
      />
      {rows.length ? (
        <ListTable
          columns={[
            "Doanh nghiệp",
            "Tra cứu mã số thuế",
            "Trạng thái",
            view === "queue" ? "Thời hạn" : "Cập nhật",
          ]}
        >
          {rows.map((item) => (
            <TableRow key={item.id} className={rowStyle}>
              <TableCell className="whitespace-normal">
                <Link
                  to="/admin/verifications/$caseId"
                  params={{ caseId: item.id }}
                  className={rowLink}
                >
                  {item.declared.legalName}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {item.id} · MST {item.tax}
                </p>
              </TableCell>
              <TableCell className="text-muted-foreground">
                <span className="md:hidden">Tra cứu: </span>
                {outcomes[item.lookup.outcome]}
              </TableCell>
              <TableCell>
                <StateBadge state={stateOf(item)} />
              </TableCell>
              <TableCell
                className={cn(
                  "text-muted-foreground",
                  isLate(item) && "font-medium text-destructive",
                )}
              >
                {item.status === "review" && "Nhận "}
                {timing(item)}
              </TableCell>
            </TableRow>
          ))}
        </ListTable>
      ) : (
        <EmptyList
          filtered={inView.length > 0}
          clear={() => filters.update({ q: "", state: undefined })}
        >
          {empty}
        </EmptyList>
      )}
    </>
  );
}
