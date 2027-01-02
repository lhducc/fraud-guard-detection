import { useEffect, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  isLate,
  outcomes,
  stateOf,
  states,
  timing,
  viewOf,
  views,
  type State,
  type VerificationCase,
  type View,
} from "./cases";
import { useCases } from "./cases-context";
import { StateBadge } from "./state-badge";

export type ListSearch = { view?: View; state?: State; q?: string };

/** Late cases first, then the ones waiting longest. */
const byUrgency = (a: VerificationCase, b: VerificationCase) =>
  Number(isLate(b)) - Number(isLate(a)) ||
  (a.events[0]?.at ?? 0) - (b.events[0]?.at ?? 0);
const byNewest = (a: VerificationCase, b: VerificationCase) =>
  (b.events[0]?.at ?? 0) - (a.events[0]?.at ?? 0);

export function CaseListPage() {
  const search = useSearch({ strict: false }) as ListSearch;
  const view = search.view ?? "queue";
  // A new view starts with its own empty search field.
  return <CaseList key={view} view={view} search={search} />;
}
function CaseList({ view, search }: { view: View; search: ListSearch }) {
  const { cases } = useCases();
  const navigate = useNavigate();
  const [query, setQuery] = useState(search.q ?? "");
  const { title, empty, states: options } = views[view];
  useEffect(() => {
    document.title = title + " | Fraud Guard";
  }, [title]);
  function update(next: Partial<ListSearch>) {
    void navigate({
      to: "/admin",
      search: { view, state: search.state, q: query || undefined, ...next },
      replace: true,
    });
  }
  const inView = cases.filter((c) => viewOf(c) === view);
  const text = query.trim().toLocaleLowerCase("vi");
  const rows = inView
    .filter(
      (c) =>
        (!search.state || stateOf(c) === search.state) &&
        [c.declared.legalName, c.tax, c.id, c.slug]
          .join(" ")
          .toLocaleLowerCase("vi")
          .includes(text),
    )
    .sort(view === "resolved" ? byNewest : byUrgency);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div
          role="group"
          aria-label="Lọc theo trạng thái"
          className="flex flex-wrap gap-2"
        >
          {[undefined, ...options].map((state) => (
            <button
              key={state ?? "all"}
              aria-pressed={search.state === state}
              className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground max-md:h-11"
              onClick={() => update({ state })}
            >
              {state ? states[state].label : "Tất cả"}
              <span className="font-normal text-muted-foreground tabular-nums">
                {state
                  ? inView.filter((c) => stateOf(c) === state).length
                  : inView.length}
              </span>
            </button>
          ))}
        </div>
        <div className="grid w-full gap-1.5 sm:w-72">
          <label htmlFor="case-search" className="text-sm font-medium">
            Tìm doanh nghiệp
          </label>
          <Input
            id="case-search"
            type="search"
            className="max-md:h-11"
            placeholder="Tên, mã số thuế hoặc mã hồ sơ"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              update({ q: e.target.value || undefined });
            }}
          />
        </div>
      </div>
      {rows.length ? (
        <div className="overflow-hidden rounded-lg border">
          {/* Phones show each case as a block instead of a wide row. */}
          <Table className="tabular-nums max-md:block">
            <TableHeader className="bg-muted max-md:sr-only">
              <TableRow>
                {[
                  "Doanh nghiệp",
                  "Tra cứu mã số thuế",
                  "Trạng thái",
                  view === "queue" ? "Thời hạn" : "Cập nhật",
                ].map((label) => (
                  <TableHead className="px-4" key={label}>
                    {label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="max-md:block">
              {rows.map((item) => (
                <TableRow
                  key={item.id}
                  className="relative max-md:grid max-md:gap-2 max-md:p-4 max-md:*:p-0"
                >
                  <TableCell className="whitespace-normal md:px-4 md:py-3">
                    {/* The link covers the row, so the whole row opens the case. */}
                    <Link
                      to="/admin/cases/$caseId"
                      params={{ caseId: item.id }}
                      className="font-medium text-primary after:absolute after:inset-0 hover:underline"
                    >
                      {item.declared.legalName}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {item.id} · MST {item.tax}
                    </p>
                  </TableCell>
                  <TableCell className="text-muted-foreground md:px-4">
                    <span className="md:hidden">Tra cứu: </span>
                    {outcomes[item.lookup.outcome]}
                  </TableCell>
                  <TableCell className="md:px-4">
                    <StateBadge state={stateOf(item)} />
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-muted-foreground md:px-4",
                      isLate(item) && "font-medium text-destructive",
                    )}
                  >
                    {item.status === "review" && "Nhận "}
                    {timing(item)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid justify-items-center gap-4 rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          <p>{inView.length ? "Không có hồ sơ nào khớp với bộ lọc." : empty}</p>
          {inView.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                update({ q: undefined, state: undefined });
              }}
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      )}
    </>
  );
}
