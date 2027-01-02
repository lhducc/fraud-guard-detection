import { useState } from "react";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminActor } from "./shared";
import { useAdmin } from "./store";
import { TargetList, useTasks, type Target } from "./tasks";

export type Panel = "Tìm kiếm" | "Trợ giúp" | "Thông báo" | "Tài khoản";

function Search({ close }: { close: () => void }) {
  const { organizations, cases, plans, payments } = useAdmin();
  const [query, setQuery] = useState("");
  const words = query.trim().toLocaleLowerCase("vi");
  const nameOf = (slug: string) =>
    organizations.find((o) => o.slug === slug)?.name ?? slug;
  const all: (Target & { text: string })[] = [
    ...organizations.map((o) => ({
      title: o.name,
      note: `Doanh nghiệp · ${o.slug}.fraudguard.top`,
      to: "/admin/organizations/" + o.slug,
      text: [o.name, o.slug, o.tax, o.contact.email].join(" "),
    })),
    ...cases.map((c) => ({
      title: c.declared.legalName,
      note: "Hồ sơ xác minh " + c.id,
      to: "/admin/verifications/" + c.id,
      text: [c.id, c.declared.legalName, c.tax].join(" "),
    })),
    ...plans.map((p) => ({
      title: "Gói " + p.name,
      note: "Gói dịch vụ",
      to: "/admin/plans/" + p.id,
      text: "Gói " + p.name,
    })),
    ...payments.map((p) => ({
      title: p.id,
      note: "Thanh toán · " + nameOf(p.slug),
      to: "/admin/payments",
      search: { q: p.id },
      text: p.id,
    })),
  ];
  const found = words
    ? all.filter((i) => i.text.toLocaleLowerCase("vi").includes(words))
    : [];
  return (
    <>
      <div className="grid gap-1.5">
        <label htmlFor="admin-search" className="font-medium">
          Từ khóa
        </label>
        <Input
          id="admin-search"
          type="search"
          className="max-md:h-11"
          placeholder="Doanh nghiệp, mã số thuế, hồ sơ, gói hoặc thanh toán"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div aria-live="polite">
        {found.length > 0 && <TargetList items={found} onOpen={close} />}
        {words && !found.length && (
          <p className="text-muted-foreground">
            Không có kết quả cho “{query.trim()}”.
          </p>
        )}
      </div>
    </>
  );
}
function Notifications({ close }: { close: () => void }) {
  const tasks = useTasks();
  return tasks.length ? (
    <TargetList items={tasks} onOpen={close} />
  ) : (
    <p className="text-muted-foreground">Không còn việc nào cần xử lý.</p>
  );
}
function Content({ panel, close }: { panel: Panel; close: () => void }) {
  switch (panel) {
    case "Tìm kiếm":
      return <Search close={close} />;
    case "Thông báo":
      return <Notifications close={close} />;
    case "Trợ giúp":
      return (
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
      );
    case "Tài khoản":
      return (
        <>
          <p>{adminActor} · Quản trị nền tảng</p>
          <Button asChild size="sm" className="w-fit max-md:h-11">
            <a href="/login">Đăng xuất</a>
          </Button>
        </>
      );
  }
}
export function AdminPanel({
  panel,
  close,
}: {
  panel?: Panel;
  close: () => void;
}) {
  return (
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
          {panel && <Content panel={panel} close={close} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
