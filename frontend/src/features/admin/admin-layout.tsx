import { useEffect, useState } from "react";
import {
  Link,
  Outlet,
  useLocation,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import {
  Bell,
  Building2,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  CreditCard,
  FolderCheck,
  History,
  House,
  Package,
  ScanSearch,
  Search,
  type LucideIcon,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { stateOf, viewNames, viewOf, views, type View } from "./cases";
import { AdminPanel, type Panel } from "./panels";
import { adminActor, format } from "./shared";
import { useTasks } from "./tasks";
import { AdminContext, useAdmin, useAdminStore } from "./store";
import "@fontsource-variable/geist";
import "@/styles/workspace.css";

type Item = {
  label: string;
  icon: LucideIcon;
  to: string;
  view?: View;
  count?: number;
};
const icons: Record<View, LucideIcon> = {
  queue: ClipboardCheck,
  "post-review": ScanSearch,
  resolved: FolderCheck,
};
const operations: Item[] = [
  { label: "Doanh nghiệp", icon: Building2, to: "/admin/organizations" },
  { label: "Gói dịch vụ", icon: Package, to: "/admin/plans" },
  { label: "Thanh toán", icon: CreditCard, to: "/admin/payments" },
  { label: "Nhật ký hoạt động", icon: History, to: "/admin/activity" },
];
const tip = (children: string) => ({ children, className: "db-theme" });

function useGroups(): { title?: string; items: Item[] }[] {
  const { cases } = useAdmin();
  // Only work that still needs an administrator gets a number.
  const outstanding: Partial<Record<View, string[]>> = {
    queue: ["review"],
    "post-review": ["pending", "flagged"],
  };
  return [
    { items: [{ label: "Tổng quan", icon: House, to: "/admin" }] },
    {
      title: "Xác minh doanh nghiệp",
      items: viewNames.map((view) => ({
        label: views[view].title,
        icon: icons[view],
        to: "/admin/verifications",
        view,
        count: cases.filter((c) => outstanding[view]?.includes(stateOf(c)))
          .length,
      })),
    },
    { title: "Vận hành", items: operations },
  ];
}
function useIsCurrent() {
  const { cases } = useAdmin();
  const path = useLocation({ select: (l) => l.pathname });
  const { caseId } = useParams({ strict: false }) as { caseId?: string };
  const search = useSearch({ strict: false }) as { view?: View };
  const open = cases.find((c) => c.id === caseId);
  const view = caseId ? open && viewOf(open) : (search.view ?? "queue");
  return (item: Item) =>
    item.to === "/admin"
      ? path.replace(/\/$/, "") === "/admin"
      : path.startsWith(item.to) && (!item.view || item.view === view);
}

function AdminSidebar({ show }: { show: (panel: Panel) => void }) {
  // TODO(API): admin.profile - Display the signed-in administrator's name
  const { organizations, plans } = useAdmin();
  const allowance = organizations.reduce(
    (sum, o) => sum + (plans.find((p) => p.id === o.planId)?.rows ?? 0),
    0,
  );
  const used = organizations.reduce((sum, o) => sum + o.rowsUsed, 0);
  const { setOpenMobile } = useSidebar();
  const href = useLocation({ select: (l) => l.href });
  const isCurrent = useIsCurrent();
  useEffect(() => setOpenMobile(false), [href, setOpenMobile]);
  return (
    <Sidebar variant="inset" collapsible="icon" className="db-theme">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="h-10 group-data-[collapsible=icon]:p-1!"
            >
              <Link to="/admin">
                <img src="/mark.svg" alt="" className="size-6 shrink-0" />
                <span className="text-base font-semibold text-white">
                  Fraud Guard
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Quản trị nền tảng">
          {useGroups().map(({ title, items }) => (
            <SidebarGroup key={title ?? "home"}>
              {title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const { label, icon: Icon, to, view, count } = item;
                    const current = isCurrent(item);
                    return (
                      <SidebarMenuItem key={label}>
                        <SidebarMenuButton
                          asChild
                          className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground max-md:h-10"
                          isActive={current}
                          tooltip={tip(label)}
                        >
                          <Link
                            to={to}
                            search={view ? { view } : {}}
                            aria-current={current ? "page" : undefined}
                          >
                            <Icon />
                            <span>{label}</span>
                          </Link>
                        </SidebarMenuButton>
                        {!!count && (
                          <SidebarMenuBadge className="text-sidebar-foreground max-md:top-2.5">
                            {count}
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <div className="grid gap-2 p-2 text-xs tabular-nums group-data-[collapsible=icon]:hidden">
          <b className="text-sm font-medium">Hạn mức toàn nền tảng</b>
          <progress
            className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-sidebar-border [&::-moz-progress-bar]:bg-[#85d5ff] [&::-webkit-progress-bar]:bg-sidebar-border [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#85d5ff]"
            value={used}
            max={allowance || 1}
            aria-label="Hạn mức toàn nền tảng"
          />
          <span>
            {format(used)} / {format(allowance)} dòng
          </span>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              aria-label="Tài khoản"
              tooltip={tip("Tài khoản")}
              onClick={() => {
                setOpenMobile(false);
                show("Tài khoản");
              }}
            >
              <Avatar className="rounded-lg">
                <AvatarFallback className="rounded-lg bg-[#cde7ff] font-semibold text-[#104587]">
                  QT
                </AvatarFallback>
              </Avatar>
              <span className="truncate font-medium">{adminActor}</span>
              <ChevronDown className="ml-auto group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
function Breadcrumb() {
  const isCurrent = useIsCurrent();
  const current = useGroups()
    .flatMap((group) => group.items)
    .find(isCurrent);
  return (
    <div className="flex-1 truncate text-sm font-medium">
      <span className="font-normal text-muted-foreground max-sm:hidden">
        Quản trị nền tảng&nbsp; / &nbsp;
      </span>
      {current?.label ?? "Xác minh doanh nghiệp"}
    </div>
  );
}

function HeaderActions({ show }: { show: (panel: Panel) => void }) {
  const waiting = useTasks().length;
  const actions: [Panel, LucideIcon][] = [
    ["Tìm kiếm", Search],
    ["Trợ giúp", CircleHelp],
    ["Thông báo", Bell],
  ];
  return actions.map(([name, Icon]) => (
    <Button
      variant="ghost"
      size="icon"
      className="relative max-md:size-11"
      key={name}
      aria-label={
        name === "Thông báo" && waiting
          ? `Thông báo, ${waiting} việc cần xử lý`
          : name
      }
      title={name}
      onClick={() => show(name)}
    >
      <Icon />
      {name === "Thông báo" && waiting > 0 && (
        <i className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#ee2338] ring-2 ring-background" />
      )}
    </Button>
  ));
}

export function AdminLayout() {
  const store = useAdminStore();
  const [panel, setPanel] = useState<Panel>();
  return (
    <AdminContext value={store}>
      <SidebarProvider className="db-theme text-foreground">
        <AdminSidebar show={setPanel} />
        <SidebarInset className="min-w-0">
          <header className="flex h-12 shrink-0 items-center gap-1 border-b px-4 lg:gap-2 lg:px-6">
            <SidebarTrigger className="-ml-1" aria-label="Menu" />
            <Separator
              orientation="vertical"
              className="mx-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb />
            <HeaderActions show={setPanel} />
          </header>
          <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 lg:p-6">
            <Outlet />
          </div>
        </SidebarInset>
        <AdminPanel panel={panel} close={() => setPanel(undefined)} />
      </SidebarProvider>
    </AdminContext>
  );
}
