import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  CircleCheck,
  CircleHelp,
  CircleX,
  FileText,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  actionOf,
  available,
  compare,
  formatTime,
  isLate,
  outcomes,
  stateOf,
  timing,
  unresolved,
  viewOf,
  views,
  type ActionName,
  type Result,
  type VerificationCase,
} from "./cases";
import { useCases } from "./cases-context";
import { StateBadge } from "./state-badge";

const results: Record<Result, { icon: LucideIcon; color: string }> = {
  pass: { icon: CircleCheck, color: "text-[#08784a]" },
  fail: { icon: CircleX, color: "text-destructive" },
  unknown: { icon: CircleHelp, color: "text-[#8a5200]" },
};
function ResultLabel({ result, text }: { result: Result; text: string }) {
  const { icon: Icon, color } = results[result];
  return (
    <span className={cn("flex items-center gap-1.5 font-medium", color)}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {text}
    </span>
  );
}
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="min-w-0 gap-4 py-5 shadow-xs">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 text-sm sm:px-6">{children}</CardContent>
    </Card>
  );
}

function Comparison({ item }: { item: VerificationCase }) {
  const words = { pass: "Khớp", fail: "Lệch", unknown: "Chưa có dữ liệu" };
  return (
    <Section title="So sánh thông tin">
      <p className="text-muted-foreground">
        Tra cứu mã số thuế {item.tax} lúc {formatTime(item.lookup.at)}:{" "}
        <span className="font-medium text-foreground">
          {outcomes[item.lookup.outcome]}
        </span>
      </p>
      <dl className="mt-2 divide-y">
        {compare(item).map(({ label, declared, found, result }) => (
          <div
            key={label}
            className="grid gap-2 py-3 @2xl/main:grid-cols-[8rem_1fr_1fr_9rem] @2xl/main:gap-4"
          >
            <dt className="font-medium">{label}</dt>
            <dd>
              <span className="block text-xs text-muted-foreground">
                Khai báo
              </span>
              {declared}
            </dd>
            <dd>
              <span className="block text-xs text-muted-foreground">
                Kết quả tra cứu
              </span>
              {found ?? "Không có"}
            </dd>
            <dd className="@2xl/main:justify-self-end">
              <ResultLabel result={result} text={words[result]} />
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function Checks({ item }: { item: VerificationCase }) {
  const words = { pass: "Đạt", fail: "Không đạt", unknown: "Chưa xác định" };
  return (
    <Section title="Kiểm tra khác">
      <ul className="-my-3 divide-y">
        {item.checks.map(({ label, result, note }) => (
          <li
            key={label}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
          >
            <div>
              <p className="font-medium">{label}</p>
              <p className="text-muted-foreground">{note}</p>
            </div>
            <ResultLabel result={result} text={words[result]} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Documents({ item }: { item: VerificationCase }) {
  // TODO(API): verifications.document - Open a submitted file after checking access and logging the view
  return (
    <Section title="Giấy tờ đã nộp">
      {item.documents.length ? (
        <>
          <ul className="-mt-3 divide-y">
            {item.documents.map(({ name, kind, at }) => (
              <li key={name} className="flex items-start gap-3 py-3">
                <FileText
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-medium">{kind}</p>
                  <p className="break-words text-muted-foreground">
                    {name} · {formatTime(at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground">Chưa thể mở tệp tại đây.</p>
        </>
      ) : (
        <p className="text-muted-foreground">Chưa có giấy tờ nào.</p>
      )}
    </Section>
  );
}

function Decision({ item }: { item: VerificationCase }) {
  const { submit } = useCases();
  const [open, setOpen] = useState<ActionName>();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const choices = available(item);
  const action = open && actionOf(open);
  const gaps = unresolved(item);
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  function choose(name?: ActionName) {
    setOpen(name);
    setReason("");
    setError("");
    setSaved("");
  }
  function send(event: FormEvent) {
    event.preventDefault();
    if (!open || !action) return;
    if (action.required && !reason.trim()) {
      setError("Nhập " + action.field.toLocaleLowerCase("vi") + ".");
      field.current?.focus();
      return;
    }
    if (!submit(item.id, open, reason)) {
      setError("Chưa lưu được quyết định. Vui lòng thử lại sau.");
      return;
    }
    choose();
    setSaved("Đã thêm vào lịch sử: " + action.event + ".");
  }
  return (
    <Section title="Quyết định">
      <p role="status" className={cn(saved && "mb-4 text-[#08784a]")}>
        {saved}
      </p>
      {action ? (
        <form noValidate onSubmit={send} className="grid gap-3">
          {(open === "approve" || open === "confirm") && gaps > 0 && (
            <p className="rounded-md bg-[#fff4e0] p-3 text-[#6b4000]">
              Còn {gaps} mục lệch hoặc chưa xác định. Hãy xem lại trước khi xác
              nhận.
            </p>
          )}
          <div className="grid gap-1.5">
            <label htmlFor="reason" className="font-medium">
              {action.field}
            </label>
            <textarea
              id="reason"
              ref={field}
              rows={4}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs aria-invalid:border-destructive md:text-sm"
              value={reason}
              required={action.required}
              aria-invalid={!!error}
              aria-describedby="reason-note reason-error"
              onChange={(e) => {
                setReason(e.target.value);
                setError("");
              }}
            />
            <p id="reason-note" className="text-xs text-muted-foreground">
              {action.shared
                ? "Doanh nghiệp sẽ thấy nội dung này."
                : "Chỉ quản trị viên thấy nội dung này."}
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
              action.danger && "bg-destructive hover:bg-destructive/90",
            )}
          >
            {action.label}: {item.declared.legalName}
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
          {choices.map((name, index) => (
            <Button
              key={name}
              variant={
                index === 0 && !actionOf(name).danger ? "primary" : "outline"
              }
              className={cn(
                "min-h-11",
                actionOf(name).danger && "text-destructive",
              )}
              onClick={() => choose(name)}
            >
              {actionOf(name).label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground">
          Doanh nghiệp chưa nộp giấy tờ nên chưa thể quyết định.
        </p>
      )}
    </Section>
  );
}

function History({ item }: { item: VerificationCase }) {
  return (
    <Section title="Lịch sử">
      <ol className="grid gap-5 border-l pl-4">
        {item.events.map(({ at, actor, title, reason }, index) => (
          <li key={item.events.length - index} className="relative">
            <i className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-primary" />
            <p className="font-medium">{title}</p>
            {reason && <p className="break-words">{reason}</p>}
            <p className="text-xs text-muted-foreground">
              {actor} · {formatTime(at)}
            </p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function CaseDetailPage() {
  const { caseId } = useParams({ strict: false }) as { caseId?: string };
  const { cases } = useCases();
  const item = cases.find((c) => c.id === caseId);
  const name = item?.declared.legalName ?? "Không tìm thấy hồ sơ";
  useEffect(() => {
    document.title = name + " | Fraud Guard";
    window.scrollTo(0, 0);
  }, [name]);
  const view = item ? viewOf(item) : "queue";
  const back = (
    <Link
      to="/admin"
      search={{ view }}
      className="flex w-fit items-center gap-2 text-sm font-medium text-primary hover:underline max-md:min-h-11"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {views[view].title}
    </Link>
  );
  if (!item)
    return (
      <>
        {back}
        <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
        <p className="text-sm text-muted-foreground">
          Hồ sơ {caseId} không tồn tại.
        </p>
      </>
    );
  return (
    <>
      {back}
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          {name}
        </h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          {item.postReview && item.status === "verified" && (
            <StateBadge state="verified" />
          )}
          <StateBadge state={stateOf(item)} />
          <span>
            {item.id} · {item.slug}.fraudguard.top
          </span>
          {(item.status === "waiting" || item.status === "info") && (
            <span
              className={cn(isLate(item) && "font-medium text-destructive")}
            >
              Hạn nộp giấy tờ: {timing(item)}
            </span>
          )}
        </div>
      </div>
      <div className="grid items-start gap-4 @4xl/main:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Phones get the evidence first, then the decision. */}
        <div className="grid min-w-0 gap-4">
          <Comparison item={item} />
          <Checks item={item} />
          <Documents item={item} />
        </div>
        <div className="grid min-w-0 gap-4">
          <Decision key={item.id} item={item} />
          <Section title="Người đăng ký">
            <p className="font-medium">{item.applicant.name}</p>
            <p>{item.applicant.title}</p>
            <p className="break-words text-muted-foreground">
              {item.applicant.email}
            </p>
          </Section>
          <History item={item} />
        </div>
      </div>
    </>
  );
}
