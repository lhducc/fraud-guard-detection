import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Link,
  Outlet,
  useLocation,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import {
  ClipboardCheck,
  FolderCheck,
  LogOut,
  ScanSearch,
  type LucideIcon,
} from "lucide-react";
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
import {
  decide,
  initialCases,
  stateOf,
  viewNames,
  viewOf,
  views,
  type View,
} from "./cases";
import { CasesContext, useCases, type Cases } from "./cases-context";
import "@fontsource-variable/geist";
import "@/styles/workspace.css";

const icons: Record<View, LucideIcon> = {
  queue: ClipboardCheck,
  "post-review": ScanSearch,
  resolved: FolderCheck,
};
const tip = (children: string) => ({ children, className: "db-theme" });

function AdminSidebar({ current }: { current?: View }) {
  const { cases } = useCases();
  const { setOpenMobile } = useSidebar();
  const path = useLocation({ select: (l) => l.href });
  useEffect(() => setOpenMobile(false), [path, setOpenMobile]);
  // Only work that still needs an administrator gets a number.
  const outstanding: Partial<Record<View, number>> = {
    queue: cases.filter((c) => stateOf(c) === "review").length,
    "post-review": cases.filter((c) =>
      ["pending", "flagged"].includes(stateOf(c)),
    ).length,
  };
  return (
    <Sidebar variant="inset" collapsible="icon" className="db-theme">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="h-10 group-data-[collapsible=icon]:p-1!"
            >
              <Link to="/admin" search={{ view: "queue" }}>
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
          <SidebarGroup>
            <SidebarGroupLabel>Xác minh doanh nghiệp</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {viewNames.map((view) => {
                  const Icon = icons[view];
                  const count = outstanding[view];
                  return (
                    <SidebarMenuItem key={view}>
                      <SidebarMenuButton
                        asChild
                        className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground max-md:h-10"
                        isActive={view === current}
                        tooltip={tip(views[view].title)}
                      >
                        <Link
                          to="/admin"
                          search={{ view }}
                          aria-current={view === current ? "page" : undefined}
                        >
                          <Icon />
                          <span>{views[view].title}</span>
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
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip={tip("Đăng xuất")}
              className="max-md:h-10"
            >
              <a href="/login">
                <LogOut />
                <span>Đăng xuất</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AdminLayout() {
  const [cases, setCases] = useState(initialCases);
  const submit = useCallback<Cases["submit"]>((id, action, reason) => {
    // TODO(API): verifications.decide - Record the decision, reason and reviewer, and reject stale case versions
    if (!import.meta.env.DEV) return false;
    setCases((all) =>
      all.map((c) => (c.id === id ? decide(c, action, reason) : c)),
    );
    return true;
  }, []);
  const value = useMemo(() => ({ cases, submit }), [cases, submit]);
  const { caseId } = useParams({ strict: false }) as { caseId?: string };
  const search = useSearch({ strict: false }) as { view?: View };
  const open = cases.find((c) => c.id === caseId);
  const current = caseId ? open && viewOf(open) : (search.view ?? "queue");
  return (
    <CasesContext value={value}>
      <SidebarProvider className="db-theme text-foreground">
        <AdminSidebar current={current} />
        <SidebarInset className="min-w-0">
          <header className="flex h-12 shrink-0 items-center gap-1 border-b px-4 lg:gap-2 lg:px-6">
            <SidebarTrigger className="-ml-1" aria-label="Menu" />
            <Separator
              orientation="vertical"
              className="mx-2 data-[orientation=vertical]:h-4"
            />
            <div className="flex-1 truncate text-sm font-medium">
              <span className="font-normal text-muted-foreground max-sm:hidden">
                Quản trị nền tảng&nbsp; / &nbsp;
              </span>
              Xác minh doanh nghiệp
            </div>
          </header>
          <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 lg:p-6">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </CasesContext>
  );
}
