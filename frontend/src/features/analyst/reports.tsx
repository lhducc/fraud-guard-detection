import { Link, useParams } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  BackLink,
  Facts,
  ListTable,
  Missing,
  PageTitle,
  rowLink,
  rowStyle,
  Section,
  Status,
} from "@/components/workspace/parts";
import { format, money, percent } from "@/lib/format";
import { periods } from "@/lib/transactions";
import { downloadCsv } from "./csv";
import { analyst, monthly, year } from "./records";
import { useAnalyst } from "./store";

const progress = (open: number) =>
  open
    ? { label: `Còn ${format(open)} chưa kết luận`, dot: "bg-[#ff9c06]" }
    : { label: "Đã kết luận hết", dot: "bg-[#0ab367]" };

export function ReportListPage() {
  const { alerts } = useAnalyst();
  const reports = periods
    .map((month) => monthly(month, alerts))
    .filter((r) => r.examined);
  return (
    <>
      <PageTitle>Báo cáo</PageTitle>
      {reports.length ? (
        <ListTable
          columns={[
            "Tháng",
            "Đã xem xét",
            "Bất thường",
            "Đúng bất thường",
            "Báo nhầm",
            "Tiến độ",
          ]}
        >
          {reports.map((r) => (
            <TableRow key={r.month} className={rowStyle}>
              <TableCell>
                <Link
                  to="/analyst/reports/$month"
                  params={{ month: String(r.month) }}
                  className={rowLink}
                >
                  Tháng {r.month}, {year}
                </Link>
              </TableCell>
              <TableCell>
                {format(r.examined)}
                <span className="md:hidden"> giao dịch đã xem xét</span>
              </TableCell>
              <TableCell>
                {format(r.flagged)} ({percent(r.flagged, r.examined)})
                <span className="md:hidden"> bất thường</span>
              </TableCell>
              <TableCell>
                {format(r.confirmed.length)}
                <span className="md:hidden"> đúng bất thường</span>
              </TableCell>
              <TableCell>
                {format(r.dismissed)}
                <span className="md:hidden"> báo nhầm</span>
              </TableCell>
              <TableCell>
                <Status {...progress(r.open)} />
              </TableCell>
            </TableRow>
          ))}
        </ListTable>
      ) : (
        <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Chưa có báo cáo nào. Báo cáo xuất hiện sau khi phân tích hoàn tất.
        </p>
      )}
    </>
  );
}

export function ReportPage() {
  const params = useParams({ strict: false }) as { month?: string };
  const { alerts } = useAnalyst();
  const month = periods.find((m) => String(m) === params.month);
  const report = month && monthly(month, alerts);
  if (!report || !report.examined)
    return (
      <Missing to="/analyst/reports" back="Báo cáo">
        Không tìm thấy báo cáo
      </Missing>
    );
  const { examined, flagged, confirmed, dismissed, open, value } = report;
  const reasonOf = (events: (typeof confirmed)[number]["events"]) =>
    events.find((e) => e.title.startsWith("Kết luận"))?.reason ?? "";
  const summary: [string, string][] = [
    ["Giao dịch được xem xét", format(examined)],
    ["Bất thường", `${format(flagged)} (${percent(flagged, examined)})`],
    ["Đúng bất thường", format(confirmed.length)],
    ["Báo nhầm", format(dismissed)],
    ["Chưa kết luận", format(open)],
    ["Giá trị đúng bất thường", money(value)],
  ];
  return (
    <>
      <BackLink to="/analyst/reports">Báo cáo</BackLink>
      <PageTitle
        action={
          // TODO(API): reports.export - Produce the agreed report format from recorded findings
          <Button
            size="sm"
            className="max-md:h-11"
            onClick={() =>
              downloadCsv(`bao-cao-thang-${month}-${year}.csv`, [
                ["Doanh nghiệp", analyst.workspace?.company ?? ""],
                ["Kỳ báo cáo", `Tháng ${month}/${year}`],
                ...summary,
                [],
                ["Mã giao dịch", "Thời gian", "Đối tác", "Số tiền", "Căn cứ"],
                ...confirmed.map((a) => [
                  a.id,
                  a.date,
                  a.party,
                  a.amount,
                  reasonOf(a.events),
                ]),
              ])
            }
          >
            <Download />
            Tải báo cáo CSV
          </Button>
        }
      >
        {`Báo cáo tháng ${month}, ${year}`}
      </PageTitle>
      {open > 0 && (
        <p className="rounded-md bg-[#fff4e0] p-3 text-sm text-[#6b4000]">
          Còn {format(open)} cảnh báo chưa có kết luận nên số liệu có thể thay
          đổi.{" "}
          <Link
            to="/analyst/alerts"
            search={{ month: String(month) }}
            className="font-medium underline"
          >
            Tiếp tục điều tra
          </Link>
        </p>
      )}
      <Section title="Tóm tắt">
        <Facts items={summary} />
      </Section>
      <section className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <h2 className="font-semibold">Giao dịch đúng bất thường</h2>
        {confirmed.length ? (
          <ListTable columns={["Giao dịch", "Số tiền", "Căn cứ kết luận"]}>
            {confirmed.map((a) => (
              <TableRow key={a.id} className={rowStyle}>
                <TableCell className="whitespace-normal">
                  <Link
                    to="/analyst/alerts/$alertId"
                    params={{ alertId: a.id }}
                    className={rowLink}
                  >
                    {a.party}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {a.id} · {a.date}
                  </p>
                </TableCell>
                <TableCell className="font-medium">{money(a.amount)}</TableCell>
                <TableCell className="whitespace-normal text-muted-foreground">
                  {reasonOf(a.events)}
                </TableCell>
              </TableRow>
            ))}
          </ListTable>
        ) : (
          <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            Chưa có giao dịch nào được kết luận là đúng bất thường.
          </p>
        )}
      </section>
    </>
  );
}
