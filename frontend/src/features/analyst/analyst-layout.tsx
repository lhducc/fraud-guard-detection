import { useLocation } from "@tanstack/react-router";
import {
  Building2,
  ChartNoAxesColumnIncreasing,
  Database,
  FileText,
  House,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkspaceShell } from "@/components/workspace/shell";
import { SearchPanel, TaskPanel } from "@/components/workspace/target-list";
import { allowance, analyst, usageOf } from "./records";
import {
  AnalystContext,
  useAnalyst,
  useAnalystStore,
  useSearchItems,
  useTasks,
} from "./store";

const pages = [
  ["Dữ liệu", Database, "/analyst/datasets"],
  ["Phân tích", ChartNoAxesColumnIncreasing, "/analyst/analyses"],
  ["Điều tra", Search, "/analyst/alerts"],
  ["Báo cáo", FileText, "/analyst/reports"],
] as const;

function AnalystShell() {
  const { alerts, runs } = useAnalyst();
  const path = useLocation({ select: (l) => l.pathname });
  const tasks = useTasks();
  const items = useSearchItems();
  const { workspace, name, initials } = analyst;
  const { used, held } = usageOf(runs);
  return (
    <WorkspaceShell
      area="Không gian phân tích"
      home="/analyst"
      identity={{ icon: Building2, label: workspace?.company ?? "" }}
      groups={[
        {
          items: [
            {
              label: "Tổng quan",
              icon: House,
              to: "/analyst",
              current: path.replace(/\/$/, "") === "/analyst",
            },
            ...pages.map(([label, icon, to]) => ({
              label,
              icon,
              to,
              current: path.startsWith(to),
              count:
                label === "Điều tra"
                  ? alerts.filter((a) => a.status === 0).length
                  : 0,
            })),
          ],
        },
      ]}
      usage={{
        label: "Hạn mức sử dụng",
        used: used + held,
        limit: allowance,
      }}
      account={{ name, initials }}
      waiting={tasks.length}
      panels={{
        "Tìm kiếm": (close) => (
          <SearchPanel
            items={items}
            placeholder="Mã giao dịch, đối tác, tệp hoặc lần phân tích"
            close={close}
          />
        ),
        "Thông báo": (close) => <TaskPanel items={tasks} close={close} />,
        "Trợ giúp": () => (
          <>
            <p>
              Tải tệp lên, ghép cột và sửa các dòng lỗi trước khi phân tích. Chỉ
              những dòng hợp lệ mới được tính vào hạn mức.
            </p>
            <p>
              Cảnh báo cho biết giao dịch nào khác thường. Hãy đối chiếu chứng
              từ gốc trước khi kết luận, vì một cảnh báo chưa chứng minh có gian
              lận.
            </p>
            <p>
              Tỷ lệ bất thường là số giao dịch bị cảnh báo trên tổng số giao
              dịch được xem xét.
            </p>
          </>
        ),
        "Tài khoản": () => (
          <>
            <div>
              <p className="font-medium">
                {name} · {workspace?.role}
              </p>
              <p className="text-muted-foreground">{workspace?.company}</p>
            </div>
            <Button asChild size="sm" className="w-fit max-md:h-11">
              <a href="/login">Đăng xuất</a>
            </Button>
          </>
        ),
      }}
    />
  );
}
export function AnalystLayout() {
  const store = useAnalystStore();
  return (
    <AnalystContext value={store}>
      <AnalystShell />
    </AnalystContext>
  );
}
