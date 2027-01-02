import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import {
  Bell,
  ChevronDown,
  CircleHelp,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { Dialog } from "radix-ui";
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
import { format } from "@/lib/format";
import "@fontsource-variable/geist";
import "@/styles/workspace.css";

export type NavItem = {
  label: string;
  icon: LucideIcon;
  to: string;
  search?: Record<string, string>;
  current: boolean;
  /** Work still waiting behind this item. */
  count?: number;
};
export type NavGroup = { title?: string; items: NavItem[] };
type PanelName = "Tìm kiếm" | "Trợ giúp" | "Thông báo" | "Tài khoản";
type ShellProps = {
  /** Names the area in the navigation and breadcrumb. */
  area: string;
  home: string;
  identity?: { icon: LucideIcon; label: string };
  groups: NavGroup[];
  usage: { label: string; used: number; limit: number };
  account: { name: string; initials: string };
  waiting: number;
  panels: Record<PanelName, (close: () => void) => ReactNode>;
};
const headerPanels: [PanelName, LucideIcon][] = [
  ["Tìm kiếm", Search],
  ["Trợ giúp", CircleHelp],
  ["Thông báo", Bell],
];
const tip = (children: string) => ({ children, className: "db-theme" });

function Navigation({
  area,
  home,
  identity,
  groups,
  usage,
  account,
  show,
}: ShellProps & { show: (panel: PanelName) => void }) {
  const { setOpenMobile } = useSidebar();
  const href = useLocation({ select: (l) => l.href });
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
              <Link to={home}>
                <img src="/mark.svg" alt="" className="size-6 shrink-0" />
                <span className="text-base font-semibold text-white">
                  Fraud Guard
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {identity && (
            <SidebarMenuItem className="flex h-10 items-center gap-2 rounded-md border border-sidebar-border px-2 text-sm group-data-[collapsible=icon]:hidden">
              <identity.icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{identity.label}</span>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={area}>
          {groups.map(({ title, items }) => (
            <SidebarGroup key={title ?? "home"}>
              {title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map(
                    ({ label, icon: Icon, to, search, current, count }) => (
                      <SidebarMenuItem key={label}>
                        <SidebarMenuButton
                          asChild
                          className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground max-md:h-10"
                          isActive={current}
                          tooltip={tip(label)}
                        >
                          <Link
                            to={to}
                            search={search ?? {}}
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
                    ),
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <div className="grid gap-2 p-2 text-xs tabular-nums group-data-[collapsible=icon]:hidden">
          <b className="text-sm font-medium">{usage.label}</b>
          <progress
            className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-sidebar-border [&::-moz-progress-bar]:bg-[#85d5ff] [&::-webkit-progress-bar]:bg-sidebar-border [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#85d5ff]"
            value={usage.used}
            max={usage.limit || 1}
            aria-label={usage.label}
          />
          <span>
            {format(usage.used)} / {format(usage.limit)} dòng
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
                  {account.initials}
                </AvatarFallback>
              </Avatar>
              <span className="truncate font-medium">{account.name}</span>
              <ChevronDown className="ml-auto group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function WorkspaceShell(props: ShellProps) {
  const { area, groups, waiting, panels } = props;
  const [panel, setPanel] = useState<PanelName>();
  const close = () => setPanel(undefined);
  const current = groups.flatMap((g) => g.items).find((item) => item.current);
  return (
    <SidebarProvider className="db-theme text-foreground">
      <Navigation {...props} show={setPanel} />
      <SidebarInset className="min-w-0">
        <header className="flex h-12 shrink-0 items-center gap-1 border-b px-4 lg:gap-2 lg:px-6">
          <SidebarTrigger className="-ml-1" aria-label="Menu" />
          <Separator
            orientation="vertical"
            className="mx-2 data-[orientation=vertical]:h-4"
          />
          <div className="flex-1 truncate text-sm font-medium">
            {current ? (
              <>
                <span className="font-normal text-muted-foreground max-sm:hidden">
                  {area}&nbsp; / &nbsp;
                </span>
                {current.label}
              </>
            ) : (
              area
            )}
          </div>
          {headerPanels.map(([name, Icon]) => {
            const alert = name === "Thông báo" && waiting > 0;
            return (
              <Button
                variant="ghost"
                size="icon"
                className="relative max-md:size-11"
                key={name}
                aria-label={
                  alert ? `Thông báo, ${waiting} việc cần xử lý` : name
                }
                title={name}
                onClick={() => setPanel(name)}
              >
                <Icon />
                {alert && (
                  <i className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#ee2338] ring-2 ring-background" />
                )}
              </Button>
            );
          })}
        </header>
        <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 lg:p-6">
          <Outlet />
        </div>
      </SidebarInset>
      <Dialog.Root open={!!panel} onOpenChange={(open) => !open && close()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content
            aria-describedby={undefined}
            className="db-theme fixed top-1/2 left-1/2 z-50 grid max-h-[85dvh] w-[min(92vw,40rem)] -translate-x-1/2 -translate-y-1/2 grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto rounded-lg border bg-background p-4 text-sm text-foreground shadow-lg sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <Dialog.Title className="text-lg font-semibold">
                {panel}
              </Dialog.Title>
              <Dialog.Close asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-my-2 -mr-2 max-md:size-11"
                  aria-label="Đóng"
                >
                  <X />
                </Button>
              </Dialog.Close>
            </div>
            {panel && panels[panel](close)}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </SidebarProvider>
  );
}
