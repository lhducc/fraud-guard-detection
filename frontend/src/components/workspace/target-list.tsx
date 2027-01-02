import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";

export type Target = {
  title: string;
  note: string;
  to: string;
  search?: Record<string, string>;
};
export function TargetList({
  items,
  onOpen,
}: {
  items: Target[];
  onOpen?: () => void;
}) {
  return (
    <ul className="divide-y">
      {items.map(({ title, note, to, search }) => (
        <li key={to + title + note}>
          <Link
            to={to}
            search={search ?? {}}
            onClick={onOpen}
            className="group flex items-center justify-between gap-4 py-3"
          >
            <span className="min-w-0">
              <span className="block font-medium break-words text-primary group-hover:underline">
                {title}
              </span>
              <span className="text-muted-foreground">{note}</span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
const shown = 30;
/** Searches everything the signed-in person can open. */
export function SearchPanel({
  items,
  placeholder,
  close,
}: {
  items: (Target & { text: string })[];
  placeholder: string;
  close: () => void;
}) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLocaleLowerCase("vi");
  const found = words
    ? items.filter((i) => i.text.toLocaleLowerCase("vi").includes(words))
    : [];
  return (
    <>
      <div className="grid gap-1.5">
        <label htmlFor="workspace-search" className="font-medium">
          Từ khóa
        </label>
        <Input
          id="workspace-search"
          type="search"
          className="max-md:h-11"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div aria-live="polite">
        {found.length > 0 && (
          <TargetList items={found.slice(0, shown)} onOpen={close} />
        )}
        {found.length > shown && (
          <p className="pt-3 text-muted-foreground">
            Đang hiện {shown} trên {found.length} kết quả. Nhập thêm từ khóa để
            thu hẹp.
          </p>
        )}
        {words && !found.length && (
          <p className="text-muted-foreground">
            Không có kết quả cho “{query.trim()}”.
          </p>
        )}
      </div>
    </>
  );
}
export function TaskPanel({
  items,
  close,
}: {
  items: Target[];
  close: () => void;
}) {
  return items.length ? (
    <TargetList items={items} onOpen={close} />
  ) : (
    <p className="text-muted-foreground">Không còn việc nào cần xử lý.</p>
  );
}
