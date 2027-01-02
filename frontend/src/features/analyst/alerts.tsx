import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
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
  Status,
  useFilters,
} from "@/components/workspace/parts";
import { money } from "@/lib/format";
import { periods } from "@/lib/transactions";
import {
  alertFilters,
  alertState,
  analyst,
  choicesFor,
  year,
  type Alert,
} from "./records";
import { useAnalyst } from "./store";

export function MonthSelect({
  month,
  onChange,
}: {
  month: number;
  onChange: (month: number) => void;
}) {
  return (
    <label className="relative flex items-center [&_svg]:pointer-events-none [&_svg]:absolute [&_svg]:size-4 [&_svg]:text-muted-foreground">
      <CalendarDays className="left-3" />
      <select
        className="h-9 w-full appearance-none rounded-md border border-input bg-background pr-8 pl-9 text-sm font-medium shadow-xs max-md:h-11"
        aria-label="Tháng"
        value={month}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {periods.map((m) => (
          <option key={m} value={m}>
            Tháng {m}, {year}
          </option>
        ))}
      </select>
      <ChevronDown className="right-3" />
    </label>
  );
}
export function useMonth() {
  const { month } = useSearch({ strict: false }) as { month?: string };
  return periods.find((m) => String(m) === month) ?? periods[0]!;
}

export function AlertTable({ rows }: { rows: Alert[] }) {
  return (
    <ListTable columns={["Giao dịch", "Dấu hiệu", "Số tiền", "Trạng thái"]}>
      {rows.map((alert) => (
        <TableRow key={alert.id} className={rowStyle}>
          <TableCell className="whitespace-normal">
            <Link
              to="/analyst/alerts/$alertId"
              params={{ alertId: alert.id }}
              className={rowLink}
            >
              {alert.party}
            </Link>
            <p className="text-xs text-muted-foreground">
              {alert.id} · {alert.date}
            </p>
          </TableCell>
          <TableCell className="whitespace-normal text-muted-foreground">
            {alert.evidence.title}
          </TableCell>
          <TableCell className="font-medium">{money(alert.amount)}</TableCell>
          <TableCell>
            <Status {...alertState(alert)} />
          </TableCell>
        </TableRow>
      ))}
    </ListTable>
  );
}

export function AlertListPage() {
  const month = useMonth();
  // A new month starts with its own filters.
  return <AlertList key={month} month={month} />;
}
const pageSize = 20;
function AlertList({ month }: { month: number }) {
  const { alerts } = useAnalyst();
  const navigate = useNavigate();
  const filters = useFilters("/analyst/alerts", { month: String(month) });
  const [limit, setLimit] = useState(pageSize);
  const inMonth = alerts.filter((a) => a.month === month);
  const matches = alertFilters.find(([key]) => key === filters.state)?.[2];
  const rows = inMonth.filter(
    (a) => (!matches || matches(a)) && filters.matches(a.id, a.party),
  );
  return (
    <>
      <PageTitle
        action={
          <MonthSelect
            month={month}
            onChange={(next) =>
              void navigate({
                to: "/analyst/alerts",
                search: { month: String(next) },
              })
            }
          />
        }
      >
        Điều tra
      </PageTitle>
      <FilterBar
        filters={filters}
        label="Tìm cảnh báo"
        placeholder="Mã giao dịch hoặc đối tác"
        options={[
          { label: "Tất cả", count: inMonth.length },
          ...alertFilters.map(([value, label, test]) => ({
            value,
            label,
            count: inMonth.filter(test).length,
          })),
        ]}
      />
      {rows.length ? (
        <>
          <AlertTable rows={rows.slice(0, limit)} />
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <p>
              Đang hiện {Math.min(limit, rows.length)} trên {rows.length} cảnh
              báo.
            </p>
            {rows.length > limit && (
              <Button
                variant="outline"
                size="sm"
                className="max-md:h-11"
                onClick={() => setLimit(limit + pageSize)}
              >
                Xem thêm
              </Button>
            )}
          </div>
        </>
      ) : (
        <EmptyList
          filtered={inMonth.length > 0}
          clear={() => filters.update({ q: "", state: undefined })}
        >
          Chưa có cảnh báo nào trong tháng này.
        </EmptyList>
      )}
    </>
  );
}

export function AlertPage() {
  const { alertId } = useParams({ strict: false }) as { alertId?: string };
  const { alerts, runs, submitAlert } = useAnalyst();
  const alert = alerts.find((a) => a.id === alertId);
  if (!alert)
    return (
      <Missing to="/analyst/alerts" back="Điều tra">
        Không tìm thấy cảnh báo
      </Missing>
    );
  const run = runs.find((r) => r.month === alert.month && r.state === "done");
  const related = alerts
    .filter((a) => a.party === alert.party && a.id !== alert.id)
    .slice(0, 5);
  return (
    <>
      <BackLink to="/analyst/alerts" search={{ month: String(alert.month) }}>
        {`Điều tra tháng ${alert.month}`}
      </BackLink>
      <div className="grid gap-2">
        <PageTitle>{alert.party}</PageTitle>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          <Status {...alertState(alert)} />
          <span>{alert.id}</span>
        </div>
      </div>
      <div className="grid items-start gap-4 @4xl/main:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-4">
          <Section title="Vì sao có cảnh báo">
            <p className="mb-5 font-medium">{alert.evidence.title}</p>
            <Facts items={alert.evidence.facts} />
            <p className="mt-5 text-muted-foreground">
              Đối chiếu số tiền, người nhận và thời gian với chứng từ gốc trước
              khi kết luận.
            </p>
          </Section>
          <Section title="Giao dịch">
            <Facts
              items={[
                ["Số tiền", money(alert.amount)],
                ["Thời gian", alert.date],
                ["Đối tác", alert.party],
                ...(run
                  ? [
                      [
                        "Lần phân tích",
                        <Link
                          key={run.id}
                          to="/analyst/analyses/$runId"
                          params={{ runId: run.id }}
                          className="text-primary hover:underline"
                        >
                          {run.id}
                        </Link>,
                      ] as [string, React.ReactNode],
                    ]
                  : []),
              ]}
            />
          </Section>
          {related.length > 0 && (
            <Section title="Cảnh báo khác của đối tác này">
              <ul className="-my-3 divide-y">
                {related.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
                  >
                    <div>
                      <Link
                        to="/analyst/alerts/$alertId"
                        params={{ alertId: a.id }}
                        className="font-medium text-primary hover:underline"
                      >
                        {money(a.amount)}
                      </Link>
                      <p className="text-muted-foreground">
                        {a.id} · {a.date}
                      </p>
                    </div>
                    <Status {...alertState(a)} />
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
        <div className="grid min-w-0 gap-4">
          <Decision
            key={alert.id}
            title="Kết luận"
            target={alert.id}
            choices={choicesFor(alert)}
            submit={(name, reason) => submitAlert(alert.id, name, reason)}
            audience={`Thành viên của ${analyst.workspace?.company} sẽ thấy nội dung này.`}
          />
          <History events={alert.events} />
        </div>
      </div>
    </>
  );
}
