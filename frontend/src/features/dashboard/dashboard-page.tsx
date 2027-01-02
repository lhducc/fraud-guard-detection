import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { memberships } from "@/lib/workspace";
import { Charts } from "@/components/workspace/charts";
import { money } from "@/lib/format";
import {
  overview,
  recent,
  statuses,
  periods,
  type Alert,
} from "@/lib/transactions";
import { DashboardSidebar } from "./dashboard-sidebar";
import "@/styles/workspace.css";

const statusStyles = ["bg-[#ff9c06]", "bg-[#1689fd]", "bg-[#0ab367]"];
const selectStyle =
  "h-9 rounded-md border border-input bg-background text-sm font-medium shadow-xs";
const choiceStyle =
  "rounded-md border px-4 py-3 text-left text-sm font-medium hover:bg-accent aria-pressed:border-primary aria-pressed:bg-accent";

function AlertTable({
  rows,
  open,
}: {
  rows: Alert[];
  open: (row: Alert) => void;
}) {
  return rows.length ? (
    <div className="overflow-hidden rounded-lg border">
      {/* Phones show each alert as a two-column block instead of a wide row. */}
      <Table className="tabular-nums max-sm:block">
        <TableHeader className="bg-muted max-sm:sr-only">
          <TableRow>
            {[
              "Mã giao dịch",
              "Thời gian",
              "Đối tác",
              "Số tiền",
              "Trạng thái",
            ].map((label) => (
              <TableHead className="px-4" key={label}>
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="max-sm:block">
          {rows.map((row) => (
            <TableRow
              className="cursor-pointer max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:items-center max-sm:gap-2 max-sm:p-3 max-sm:*:p-0 max-sm:*:even:justify-self-end"
              key={row.id}
              onClick={() => open(row)}
            >
              <TableCell className="sm:px-4 sm:py-3">
                <button
                  className="font-medium hover:underline max-sm:text-primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    open(row);
                  }}
                >
                  {row.id}
                </button>
              </TableCell>
              <TableCell className="text-muted-foreground max-sm:text-xs sm:px-4">
                {row.date}
              </TableCell>
              <TableCell className="max-sm:font-medium sm:px-4">
                {row.party}
              </TableCell>
              <TableCell className="max-sm:font-medium sm:px-4">
                {money(row.amount)}
              </TableCell>
              <TableCell className="sm:px-4">
                <Badge
                  variant="outline"
                  className="gap-1.5 text-muted-foreground"
                >
                  <i
                    className={cn(
                      "size-2 rounded-full",
                      statusStyles[row.status],
                    )}
                  />
                  {statuses[row.status]}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ) : (
    <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
      Không có cảnh báo phù hợp.
    </p>
  );
}

export function DashboardPage() {
  const [month, setMonth] = useState(12);
  const [workspace, setWorkspace] = useState(0);
  const org = memberships[workspace];
  const [panel, setPanel] = useState("");
  const [detail, setDetail] = useState<Alert>();
  const [query, setQuery] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    document.title = "Tổng quan | Fraud Guard";
  }, []);
  if (!org) return null;
  const stats = overview(org.slug, month);
  const rows = recent(org.slug, month);
  // TODO(API): dashboard.usage - Load current usage and allowance for this organization
  const usage = workspace === 0 ? 34000 : 0;
  function close() {
    modal.current?.close();
    setPanel("");
  }
  function show(name: string) {
    setQuery("");
    setPanel(name);
    if (!modal.current?.open) modal.current?.showModal();
  }
  function inspect(row: Alert) {
    setDetail(row);
    show("Chi tiết giao dịch");
  }
  function contents() {
    switch (panel) {
      case "Chi tiết giao dịch":
        return (
          detail && (
            <>
              <h3 className="font-semibold">
                {detail.id} · {detail.party}
              </h3>
              <p>
                {detail.date} · {money(detail.amount)}
              </p>
              <p>{statuses[detail.status]}</p>
              <p>
                Đối chiếu số tiền, người nhận và thời gian giao dịch với chứng
                từ gốc trước khi kết luận.
              </p>
            </>
          )
        );
      case "Cảnh báo gần đây":
      case "Điều tra":
      case "Tìm kiếm":
      case "Thông báo": {
        const filtered = rows.filter(
          (row) =>
            (panel !== "Thông báo" || row.status === 0) &&
            (row.id + " " + row.party)
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        );
        return (
          <>
            <Input
              aria-label="Tìm giao dịch"
              placeholder="Tìm mã giao dịch hoặc đối tác"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <AlertTable rows={filtered} open={inspect} />
          </>
        );
      }
      case "Chọn doanh nghiệp":
        return memberships.map((item, i) => (
          <button
            className={choiceStyle}
            key={item.slug}
            aria-pressed={workspace === i}
            onClick={() => {
              setWorkspace(i);
              close();
            }}
          >
            {item.company} · {item.role}
          </button>
        ));
      case "Trợ giúp":
        return (
          <>
            <p>
              Chọn tháng để so sánh số giao dịch mỗi ngày với tháng trước. Tỷ lệ
              bất thường là số giao dịch bị cảnh báo trên tổng số giao dịch được
              xem xét.
            </p>
            <p>
              Cảnh báo giúp xác định giao dịch cần rà soát. Hãy kiểm tra chứng
              từ trước khi kết luận có gian lận.
            </p>
          </>
        );
      case "Tài khoản":
        // TODO(API): account.profile - Display the current account name and avatar
        return (
          <>
            <p>Minh Anh · {org?.role}</p>
            <p>{org?.company}</p>
            <Button asChild size="sm">
              <a href="/login">Đăng xuất</a>
            </Button>
          </>
        );
      case "Thanh toán":
        return (
          <p>
            Đã sử dụng {usage.toLocaleString("vi-VN")} / 100.000 dòng dữ liệu.
          </p>
        );
      case "Cài đặt":
        return (
          <>
            <p>{org?.company}</p>
            <p>{org?.slug}.fraudguard.top</p>
            <button
              className={choiceStyle}
              onClick={() => show("Chọn doanh nghiệp")}
            >
              Đổi doanh nghiệp
            </button>
          </>
        );
      case "Thành viên":
        // TODO(API): members.list - Load the organization's members
        return <p>Minh Anh · {org?.role}</p>;
      case "Phân tích":
      case "Phân tích mới":
        // TODO(API): analysis.create - Submit the selected dataset for analysis
        return (
          <>
            <p>Chọn tệp giao dịch để bắt đầu phân tích.</p>
            <Input type="file" aria-label="Tệp giao dịch" accept=".csv,.xlsx" />
            <Button size="sm" className="disabled:cursor-not-allowed" disabled>
              Bắt đầu phân tích
            </Button>
            <p>Chức năng tải tệp hiện chưa khả dụng.</p>
          </>
        );
      case "Dữ liệu":
        // TODO(API): datasets.list - List files belonging to the active workspace
        return <p>Chưa có tệp dữ liệu nào.</p>;
      case "Báo cáo":
        // TODO(API): reports.list - List reports for the selected month
        return <p>Chưa có báo cáo nào trong tháng {month}.</p>;
    }
  }
  return (
    <SidebarProvider className="db-theme text-foreground">
      <DashboardSidebar
        company={org.company}
        usage={usage}
        home={() => window.scrollTo(0, 0)}
        show={show}
      />
      <SidebarInset className="min-w-0">
        <header className="flex h-12 shrink-0 items-center gap-1 border-b px-4 lg:gap-2 lg:px-6">
          <SidebarTrigger className="-ml-1" aria-label="Menu" />
          <Separator
            orientation="vertical"
            className="mx-2 data-[orientation=vertical]:h-4"
          />
          <div className="flex-1 truncate text-sm font-medium">
            <span className="font-normal text-muted-foreground max-sm:hidden">
              Không gian làm việc&nbsp; / &nbsp;
            </span>
            Tổng quan
          </div>
          {(
            [
              ["Tìm kiếm", Search],
              ["Trợ giúp", CircleHelp],
              ["Thông báo", Bell],
            ] as const
          ).map(([name, Icon]) => (
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              key={name}
              aria-label={name}
              onClick={() => show(name)}
            >
              <Icon />
              {name === "Thông báo" && rows.some((r) => r.status === 0) && (
                <i className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#ee2338] ring-2 ring-background" />
              )}
            </Button>
          ))}
        </header>
        <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 lg:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="mr-auto text-2xl font-semibold tracking-tight max-sm:w-full">
              Tổng quan
            </h1>
            <label className="relative flex items-center max-sm:flex-auto [&_svg]:pointer-events-none [&_svg]:absolute [&_svg]:size-4 [&_svg]:text-muted-foreground">
              <CalendarDays className="left-3" />
              <select
                className={cn(selectStyle, "w-full appearance-none pr-8 pl-9")}
                aria-label="Tháng báo cáo"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
              >
                {periods.map((m) => (
                  <option key={m} value={m}>
                    Tháng {m}, 2026
                  </option>
                ))}
              </select>
              <ChevronDown className="right-3" />
            </label>
            <Button
              size="sm"
              className="max-sm:flex-auto"
              onClick={() => show("Phân tích mới")}
            >
              <Plus />
              Phân tích mới
            </Button>
          </div>
          {stats ? (
            <Charts
              stats={stats}
              month={month}
              openAlerts={() => show("Cảnh báo gần đây")}
            />
          ) : (
            <Card className="block p-10 text-center text-sm text-muted-foreground shadow-xs">
              Chưa có dữ liệu giao dịch trong tháng {month}.
            </Card>
          )}
          <section className="grid grid-cols-[minmax(0,1fr)] gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">Cảnh báo gần đây</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => show("Cảnh báo gần đây")}
              >
                Xem tất cả <ArrowRight />
              </Button>
            </div>
            <AlertTable rows={rows.slice(0, 4)} open={inspect} />
          </section>
        </div>
      </SidebarInset>
      <dialog
        ref={modal}
        className="m-auto w-[min(92vw,52rem)] rounded-lg border bg-background text-foreground shadow-lg backdrop:bg-black/50"
        aria-labelledby="db-modal-title"
        onCancel={() => setPanel("")}
        onClick={(e) => {
          if (e.target === modal.current) close();
        }}
      >
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-4 text-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold" id="db-modal-title">
              {panel}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              className="-my-2 -mr-2"
              onClick={close}
              aria-label="Đóng"
            >
              <X />
            </Button>
          </div>
          {contents()}
        </div>
      </dialog>
    </SidebarProvider>
  );
}
