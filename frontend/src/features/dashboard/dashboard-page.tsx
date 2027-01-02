import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Database,
  FileText,
  House,
  Menu,
  Plus,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import { memberships } from "@/lib/workspace";
import { Charts } from "./charts";
import {
  overview,
  recent,
  risks,
  statuses,
  money,
  periods,
  type Alert,
} from "./data";
import "./dashboard.css";

const links = [
  ["Tổng quan", House],
  ["Dữ liệu", Database],
  ["Phân tích", ChartNoAxesColumnIncreasing],
  ["Điều tra", Search],
  ["Báo cáo", FileText],
  ["Thành viên", Users],
  ["Thanh toán", CreditCard],
  ["Cài đặt", Settings],
] as const;
function Status({ row }: { row: Alert }) {
  return (
    <>
      <td>
        <span className={"db-tag risk-" + row.risk}>{risks[row.risk]}</span>
      </td>
      <td>
        <span className={"db-status status-" + row.status}>
          {statuses[row.status]}
        </span>
      </td>
    </>
  );
}
function AlertTable({
  rows,
  open,
}: {
  rows: Alert[];
  open: (row: Alert) => void;
}) {
  return rows.length ? (
    <div className="db-table">
      <table>
        <thead>
          <tr>
            {[
              "Mã giao dịch",
              "Thời gian",
              "Đối tác",
              "Số tiền",
              "Rủi ro",
              "Trạng thái",
            ].map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} onClick={() => open(row)}>
              <td>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    open(row);
                  }}
                >
                  {row.id}
                </button>
              </td>
              <td>{row.date}</td>
              <td>{row.party}</td>
              <td>{money(row.amount)}</td>
              <Status row={row} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="db-empty">Không có cảnh báo phù hợp.</p>
  );
}
export function DashboardPage() {
  const [month, setMonth] = useState(12);
  const [workspace, setWorkspace] = useState(0);
  const org = memberships[workspace];
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [panel, setPanel] = useState("");
  const [detail, setDetail] = useState<Alert>();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState(-1);
  const modal = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    document.title = "Tổng quan | Fraud Guard";
    const mobile = window.matchMedia?.("(max-width: 900px)");
    const resetDrawer = () => setDrawer(false);
    mobile?.addEventListener("change", resetDrawer);
    return () => mobile?.removeEventListener("change", resetDrawer);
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
  function show(name: string, risk = -1) {
    setDrawer(false);
    setLevel(risk);
    setQuery("");
    setPanel(name);
    if (!modal.current?.open) modal.current?.showModal();
  }
  function inspect(row: Alert) {
    setDetail(row);
    show("Chi tiết giao dịch");
  }
  function overviewLink() {
    setDrawer(false);
    window.scrollTo(0, 0);
  }
  function contents() {
    switch (panel) {
      case "Chi tiết giao dịch":
        return (
          detail && (
            <>
              <h3>
                {detail.id} · {detail.party}
              </h3>
              <p>
                {detail.date} · {money(detail.amount)}
              </p>
              <p>
                Rủi ro {risks[detail.risk]?.toLowerCase()} ·{" "}
                {statuses[detail.status]}
              </p>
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
            (level === -1 || row.risk === level) &&
            (panel !== "Thông báo" || row.status === 0) &&
            (row.id + " " + row.party)
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        );
        return (
          <>
            <div className="db-filters">
              <input
                aria-label="Tìm giao dịch"
                placeholder="Tìm mã giao dịch hoặc đối tác"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                aria-label="Mức rủi ro"
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
              >
                <option value={-1}>Tất cả rủi ro</option>
                {risks.map((risk, i) => (
                  <option value={i} key={risk}>
                    {risk}
                  </option>
                ))}
              </select>
            </div>
            <AlertTable rows={filtered} open={inspect} />
          </>
        );
      }
      case "Chọn doanh nghiệp":
        return memberships.map((item, i) => (
          <button
            className="db-choice"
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
              Chọn tháng để so sánh số giao dịch mỗi ngày với tháng trước. Chọn
              một mức rủi ro để lọc những cảnh báo gần đây.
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
            <a className="db-primary" href="/login">
              Đăng xuất
            </a>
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
              className="db-choice"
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
            <input type="file" aria-label="Tệp giao dịch" accept=".csv,.xlsx" />
            <button className="db-primary" disabled>
              Bắt đầu phân tích
            </button>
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
    <div
      className={
        "db" + (collapsed ? " db-compact" : "") + (drawer ? " db-open" : "")
      }
      onKeyDown={(e) => {
        if (e.key === "Escape" && drawer) {
          setDrawer(false);
          menu.current?.focus();
        }
      }}
    >
      {drawer && (
        <button
          className="db-cover"
          aria-label="Đóng điều hướng"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside className="db-side" id="dashboard-nav">
        <button className="db-logo" onClick={overviewLink}>
          <img src="/mark.svg" alt="" />
          <span>Fraud Guard</span>
        </button>
        <button
          className="db-company"
          aria-label="Chọn doanh nghiệp"
          onClick={() => show("Chọn doanh nghiệp")}
        >
          <Building2 />
          <span>{org.company}</span>
          <ChevronDown />
        </button>
        <nav aria-label="Không gian làm việc">
          {links.map(([label, Icon], i) => (
            <div key={label}>
              {i === 5 && <div className="db-group">Tổ chức</div>}
              <button
                aria-current={i === 0 ? "page" : undefined}
                title={label}
                aria-label={label}
                onClick={() => (i === 0 ? overviewLink() : show(label))}
              >
                <Icon />
                <span>{label}</span>
              </button>
            </div>
          ))}
        </nav>
        <div className="db-bottom">
          <div className="db-quota">
            <b>Hạn mức sử dụng</b>
            <progress value={usage} max="100000" aria-label="Hạn mức sử dụng" />
            {usage.toLocaleString("vi-VN")} / 100.000 dòng
          </div>
          <button
            className="db-profile"
            aria-label="Tài khoản"
            onClick={() => show("Tài khoản")}
          >
            <i>MA</i>
            <span>Minh Anh</span>
            <ChevronDown />
          </button>
        </div>
      </aside>
      <div className="db-main" inert={drawer}>
        <header>
          <button
            ref={menu}
            aria-label="Menu"
            aria-controls="dashboard-nav"
            onClick={() =>
              window.matchMedia("(max-width: 900px)").matches
                ? setDrawer(true)
                : setCollapsed(!collapsed)
            }
          >
            <Menu />
          </button>
          <div className="db-crumb">
            <span>Không gian làm việc&nbsp; / &nbsp;</span>Tổng quan
          </div>
          {(
            [
              ["Tìm kiếm", Search],
              ["Trợ giúp", CircleHelp],
              ["Thông báo", Bell],
            ] as const
          ).map(([name, Icon]) => (
            <button key={name} aria-label={name} onClick={() => show(name)}>
              <Icon />
              {name === "Thông báo" && rows.some((r) => r.status === 0) && (
                <i />
              )}
            </button>
          ))}
        </header>
        <main>
          <div className="db-title">
            <h1>Tổng quan</h1>
            <label>
              <CalendarDays />
              <select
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
              <ChevronDown />
            </label>
            <button
              className="db-primary"
              onClick={() => show("Phân tích mới")}
            >
              <Plus />
              Phân tích mới
            </button>
          </div>
          {stats ? (
            <Charts
              stats={stats}
              month={month}
              filter={(risk) => show("Cảnh báo gần đây", risk)}
            />
          ) : (
            <section className="db-card db-empty">
              Chưa có dữ liệu giao dịch trong tháng {month}.
            </section>
          )}
          <section className="db-card db-recent">
            <div className="db-line">
              <h2>Cảnh báo gần đây</h2>
              <button onClick={() => show("Cảnh báo gần đây")}>
                Xem tất cả <ArrowRight size={18} />
              </button>
            </div>
            <AlertTable rows={rows.slice(0, 4)} open={inspect} />
          </section>
        </main>
      </div>
      <dialog
        ref={modal}
        aria-labelledby="db-modal-title"
        onCancel={() => setPanel("")}
        onClick={(e) => {
          if (e.target === modal.current) close();
        }}
      >
        <div className="db-modal">
          <div className="db-line">
            <h2 id="db-modal-title">{panel}</h2>
            <button onClick={close} aria-label="Đóng">
              <X />
            </button>
          </div>
          {contents()}
        </div>
      </dialog>
    </div>
  );
}
