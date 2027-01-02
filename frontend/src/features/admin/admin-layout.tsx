import { useLocation, useParams, useSearch } from "@tanstack/react-router";
import {
  Building2,
  ClipboardCheck,
  CreditCard,
  FolderCheck,
  History,
  House,
  Package,
  ScanSearch,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  WorkspaceShell,
  type NavGroup,
  type NavItem,
} from "@/components/workspace/shell";
import { SearchPanel, TaskPanel } from "@/components/workspace/target-list";
import { adminActor } from "./actors";
import { stateOf, viewNames, viewOf, views, type View } from "./cases";
import { AdminContext, useAdmin, useAdminStore } from "./store";
import { useSearchItems, useTasks } from "./tasks";

const icons: Record<View, LucideIcon> = {
  queue: ClipboardCheck,
  "post-review": ScanSearch,
  resolved: FolderCheck,
};
const operations: Omit<NavItem, "current">[] = [
  { label: "Doanh nghiệp", icon: Building2, to: "/admin/organizations" },
  { label: "Gói dịch vụ", icon: Package, to: "/admin/plans" },
  { label: "Thanh toán", icon: CreditCard, to: "/admin/payments" },
  { label: "Nhật ký hoạt động", icon: History, to: "/admin/activity" },
];
// Only work that still needs an administrator gets a number.
const outstanding: Partial<Record<View, string[]>> = {
  queue: ["review"],
  "post-review": ["pending", "flagged"],
};

function useGroups(): NavGroup[] {
  const { cases } = useAdmin();
  const path = useLocation({ select: (l) => l.pathname });
  const { caseId } = useParams({ strict: false }) as { caseId?: string };
  const search = useSearch({ strict: false }) as { view?: View };
  const open = cases.find((c) => c.id === caseId);
  const shownView = caseId ? open && viewOf(open) : (search.view ?? "queue");
  return [
    {
      items: [
        {
          label: "Tổng quan",
          icon: House,
          to: "/admin",
          current: path.replace(/\/$/, "") === "/admin",
        },
      ],
    },
    {
      title: "Xác minh doanh nghiệp",
      items: viewNames.map((view) => ({
        label: views[view].title,
        icon: icons[view],
        to: "/admin/verifications",
        search: { view },
        current: path.startsWith("/admin/verifications") && shownView === view,
        count: cases.filter((c) => outstanding[view]?.includes(stateOf(c)))
          .length,
      })),
    },
    {
      title: "Vận hành",
      items: operations.map((item) => ({
        ...item,
        current: path.startsWith(item.to),
      })),
    },
  ];
}

function AdminShell() {
  // TODO(API): admin.profile - Display the signed-in administrator's name
  const { organizations, plans } = useAdmin();
  const tasks = useTasks();
  const items = useSearchItems();
  return (
    <WorkspaceShell
      area="Quản trị nền tảng"
      home="/admin"
      groups={useGroups()}
      usage={{
        label: "Hạn mức toàn nền tảng",
        used: organizations.reduce((sum, o) => sum + o.rowsUsed, 0),
        limit: organizations.reduce(
          (sum, o) => sum + (plans.find((p) => p.id === o.planId)?.rows ?? 0),
          0,
        ),
      }}
      account={{ name: adminActor, initials: "QT" }}
      waiting={tasks.length}
      panels={{
        "Tìm kiếm": (close) => (
          <SearchPanel
            items={items}
            placeholder="Doanh nghiệp, mã số thuế, hồ sơ, gói hoặc thanh toán"
            close={close}
          />
        ),
        "Thông báo": (close) => <TaskPanel items={tasks} close={close} />,
        "Trợ giúp": () => (
          <>
            <p>
              Hồ sơ chờ duyệt cần được đối chiếu thông tin khai báo, kết quả tra
              cứu và giấy tờ trước khi quyết định.
            </p>
            <p>
              Hậu kiểm gồm các doanh nghiệp được duyệt tự động. Họ vẫn sử dụng
              bình thường trong lúc chờ hậu kiểm.
            </p>
            <p>
              Mỗi quyết định được lưu kèm lý do và hiển thị trong nhật ký hoạt
              động.
            </p>
          </>
        ),
        "Tài khoản": () => (
          <>
            <p>{adminActor} · Quản trị nền tảng</p>
            <Button asChild size="sm" className="w-fit max-md:h-11">
              <a href="/login">Đăng xuất</a>
            </Button>
          </>
        ),
      }}
    />
  );
}
export function AdminLayout() {
  const store = useAdminStore();
  return (
    <AdminContext value={store}>
      <AdminShell />
    </AdminContext>
  );
}
