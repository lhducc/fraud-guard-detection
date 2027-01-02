import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/format";

export type Event = {
  at: number;
  actor: string;
  title: string;
  reason?: string;
};
/** A decision someone can take, with the wording around it. */
export type Choice = {
  label: string;
  event: string;
  field: string;
  required: boolean;
  /** The business can read the reason. */
  shared?: boolean;
  danger?: boolean;
};

export function Status({ label, dot }: { label: string; dot: string }) {
  return (
    <Badge variant="outline" className="gap-1.5 text-muted-foreground">
      <i className={cn("size-2 rounded-full", dot)} />
      {label}
    </Badge>
  );
}

export function PageTitle({
  children,
  action,
}: {
  children: string;
  action?: ReactNode;
}) {
  useEffect(() => {
    document.title = children + " | Fraud Guard";
    window.scrollTo(0, 0);
  }, [children]);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-semibold tracking-tight text-balance">
        {children}
      </h1>
      {action}
    </div>
  );
}
export function BackLink({
  to,
  search,
  children,
}: {
  to: string;
  search?: Record<string, string>;
  children: string;
}) {
  return (
    <Link
      to={to}
      search={search}
      className="flex w-fit items-center gap-2 text-sm font-medium text-primary hover:underline max-md:min-h-11"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {children}
    </Link>
  );
}
export function Missing({
  to,
  back,
  children,
}: {
  to: string;
  back: string;
  children: string;
}) {
  return (
    <>
      <BackLink to={to}>{back}</BackLink>
      <PageTitle>{children}</PageTitle>
      <p className="text-sm text-muted-foreground">
        Hãy quay lại danh sách và chọn một mục khác.
      </p>
    </>
  );
}
export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="min-w-0 gap-4 py-5 shadow-xs">
      <CardHeader className="flex flex-wrap items-center justify-between px-4 sm:px-6">
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {action}
      </CardHeader>
      <CardContent className="px-4 text-sm sm:px-6">{children}</CardContent>
    </Card>
  );
}
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="-my-3 divide-y">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function History({ events }: { events: Event[] }) {
  return (
    <Section title="Lịch sử">
      {events.length ? (
        <ol className="grid gap-5 border-l pl-4">
          {events.map(({ at, actor, title, reason }, index) => (
            <li key={events.length - index} className="relative">
              <i className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-primary" />
              <p className="font-medium">{title}</p>
              {reason && <p className="break-words">{reason}</p>}
              <p className="text-xs text-muted-foreground">
                {actor} · {formatTime(at)}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground">Chưa có thay đổi nào.</p>
      )}
    </Section>
  );
}

/** Offers decisions, then asks for a reason before the named confirmation. */
export function Decision<Name extends string>({
  title,
  target,
  choices,
  submit,
  empty,
  audience,
}: {
  title: string;
  target: string;
  choices: (Choice & { name: Name; warning?: string })[];
  submit: (name: Name, reason: string) => boolean;
  empty?: string;
  /** Who can read the reason, when it is not the platform team. */
  audience?: string;
}) {
  const [open, setOpen] = useState<Name>();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const choice = choices.find((c) => c.name === open);
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  function choose(name?: Name) {
    setOpen(name);
    setReason("");
    setError("");
    setSaved("");
  }
  function send(event: FormEvent) {
    event.preventDefault();
    if (!choice) return;
    if (choice.required && !reason.trim()) {
      setError("Nhập " + choice.field.toLocaleLowerCase("vi") + ".");
      field.current?.focus();
      return;
    }
    if (!submit(choice.name, reason)) {
      setError("Chưa lưu được quyết định. Vui lòng thử lại sau.");
      return;
    }
    choose();
    setSaved("Đã thêm vào lịch sử: " + choice.event + ".");
  }
  return (
    <Section title={title}>
      <p role="status" className={cn(saved && "mb-4 text-[#08784a]")}>
        {saved}
      </p>
      {choice ? (
        <form noValidate onSubmit={send} className="grid gap-3">
          {choice.warning && (
            <p className="rounded-md bg-[#fff4e0] p-3 text-[#6b4000]">
              {choice.warning}
            </p>
          )}
          <div className="grid gap-1.5">
            <label htmlFor="reason" className="font-medium">
              {choice.field}
            </label>
            <textarea
              id="reason"
              ref={field}
              rows={4}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs aria-invalid:border-destructive md:text-sm"
              value={reason}
              required={choice.required}
              aria-invalid={!!error}
              aria-describedby="reason-note reason-error"
              onChange={(e) => {
                setReason(e.target.value);
                setError("");
              }}
            />
            <p id="reason-note" className="text-xs text-muted-foreground">
              {audience ??
                (choice.shared
                  ? "Doanh nghiệp sẽ thấy nội dung này."
                  : "Chỉ quản trị viên thấy nội dung này.")}
            </p>
            <p
              id="reason-error"
              role="alert"
              className="text-destructive empty:hidden"
            >
              {error}
            </p>
          </div>
          <Button
            type="submit"
            className={cn(
              "h-auto min-h-11",
              choice.danger && "bg-destructive hover:bg-destructive/90",
            )}
          >
            {choice.label}: {target}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => choose()}
          >
            Quay lại
          </Button>
        </form>
      ) : choices.length ? (
        <div className="grid gap-2">
          {choices.map((item, index) => (
            <Button
              key={item.name}
              variant={index === 0 && !item.danger ? "primary" : "outline"}
              className={cn("min-h-11", item.danger && "text-destructive")}
              onClick={() => choose(item.name)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">{empty}</p>
      )}
    </Section>
  );
}

export type Filter = { state?: string; q?: string };
/** Keeps a list's filters in the URL, so they survive reload and going back. */
export function useFilters(to: string, keep: Record<string, string> = {}) {
  const search = useSearch({ strict: false }) as Filter;
  const navigate = useNavigate();
  const [query, setQuery] = useState(search.q ?? "");
  function update(next: Filter) {
    const q = "q" in next ? next.q : query;
    setQuery(q ?? "");
    void navigate({
      to,
      search: { ...keep, state: search.state, ...next, q: q || undefined },
      replace: true,
    });
  }
  const words = query.trim().toLocaleLowerCase("vi");
  return {
    state: search.state,
    query,
    update,
    matches: (...texts: string[]) =>
      texts.join(" ").toLocaleLowerCase("vi").includes(words),
  };
}
export function FilterBar({
  filters: { state, query, update },
  options,
  label,
  placeholder,
}: {
  filters: ReturnType<typeof useFilters>;
  options: { value?: string; label: string; count: number }[];
  label: string;
  placeholder: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div
        role="group"
        aria-label="Lọc theo trạng thái"
        className="flex flex-wrap gap-2"
      >
        {options.map((option) => (
          <button
            key={option.value ?? "all"}
            aria-pressed={state === option.value}
            className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground max-md:h-11"
            onClick={() => update({ state: option.value })}
          >
            {option.label}
            <span className="font-normal text-muted-foreground tabular-nums">
              {option.count}
            </span>
          </button>
        ))}
      </div>
      <div className="grid w-full gap-1.5 sm:w-72">
        <label htmlFor="list-search" className="text-sm font-medium">
          {label}
        </label>
        <Input
          id="list-search"
          type="search"
          className="max-md:h-11"
          placeholder={placeholder}
          value={query}
          onChange={(e) => update({ q: e.target.value })}
        />
      </div>
    </div>
  );
}
/** Rows become stacked blocks on phones instead of a wide table. */
export const rowStyle =
  "relative max-md:grid max-md:gap-2 max-md:p-4 max-md:*:p-0 md:*:px-4 md:*:py-3";
/** Put on the row's link, so the whole row opens it. */
export const rowLink =
  "font-medium text-primary after:absolute after:inset-0 hover:underline";
export function ListTable({
  columns,
  children,
}: {
  columns: string[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table className="tabular-nums max-md:block">
        <TableHeader className="bg-muted max-md:sr-only">
          <TableRow>
            {columns.map((label) => (
              <TableHead className="px-4" key={label}>
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className="max-md:block">{children}</TableBody>
      </Table>
    </div>
  );
}
export function EmptyList({
  filtered,
  clear,
  children,
}: {
  filtered: boolean;
  clear: () => void;
  children: string;
}) {
  return (
    <div className="grid justify-items-center gap-4 rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
      <p>{filtered ? "Không có kết quả nào khớp với bộ lọc." : children}</p>
      {filtered && (
        <Button variant="outline" size="sm" onClick={clear}>
          Xóa bộ lọc
        </Button>
      )}
    </div>
  );
}
