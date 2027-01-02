import { useEffect } from "react";
import {
  Building2,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  CreditCard,
  Database,
  FileText,
  House,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const workspaceLinks = [
  ["Tổng quan", House],
  ["Dữ liệu", Database],
  ["Phân tích", ChartNoAxesColumnIncreasing],
  ["Điều tra", Search],
  ["Báo cáo", FileText],
] as const;
const organizationLinks = [
  ["Thành viên", Users],
  ["Thanh toán", CreditCard],
  ["Cài đặt", Settings],
] as const;

export function DashboardSidebar({
  company,
  usage,
  home,
  show,
}: {
  company: string;
  usage: number;
  home: () => void;
  show: (name: string) => void;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  useEffect(() => setOpenMobile(false), [isMobile, setOpenMobile]);
  function open(name: string) {
    setOpenMobile(false);
    if (name === "Tổng quan") home();
    else show(name);
  }
  const tip = (children: string) => ({ children, className: "db-theme" });
  const menu = (links: typeof workspaceLinks | typeof organizationLinks) => (
    <SidebarMenu>
      {links.map(([label, Icon]) => (
        <SidebarMenuItem key={label}>
          <SidebarMenuButton
            className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground max-md:h-10"
            isActive={label === "Tổng quan"}
            aria-current={label === "Tổng quan" ? "page" : undefined}
            aria-label={label}
            tooltip={tip(label)}
            onClick={() => open(label)}
          >
            <Icon />
            <span>{label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
  return (
    <Sidebar variant="inset" collapsible="icon" className="db-theme">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-10 group-data-[collapsible=icon]:p-1!"
              onClick={() => open("Tổng quan")}
            >
              <img src="/mark.svg" alt="" className="size-6 shrink-0" />
              <span className="text-base font-semibold text-white">
                Fraud Guard
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-10 border border-sidebar-border"
              aria-label="Chọn doanh nghiệp"
              tooltip={tip("Chọn doanh nghiệp")}
              onClick={() => open("Chọn doanh nghiệp")}
            >
              <Building2 />
              <span className="truncate">{company}</span>
              <ChevronDown className="ml-auto group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Không gian làm việc">
          <SidebarGroup>
            <SidebarGroupContent>{menu(workspaceLinks)}</SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Tổ chức</SidebarGroupLabel>
            <SidebarGroupContent>{menu(organizationLinks)}</SidebarGroupContent>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <div className="grid gap-2 p-2 text-xs tabular-nums group-data-[collapsible=icon]:hidden">
          <b className="text-sm font-medium">Hạn mức sử dụng</b>
          <progress
            className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-sidebar-border [&::-moz-progress-bar]:bg-[#85d5ff] [&::-webkit-progress-bar]:bg-sidebar-border [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#85d5ff]"
            value={usage}
            max="100000"
            aria-label="Hạn mức sử dụng"
          />
          <span>{usage.toLocaleString("vi-VN")} / 100.000 dòng</span>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              aria-label="Tài khoản"
              tooltip={tip("Tài khoản")}
              onClick={() => open("Tài khoản")}
            >
              <Avatar className="rounded-lg">
                <AvatarFallback className="rounded-lg bg-[#cde7ff] font-semibold text-[#104587]">
                  MA
                </AvatarFallback>
              </Avatar>
              <span className="truncate font-medium">Minh Anh</span>
              <ChevronDown className="ml-auto group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
