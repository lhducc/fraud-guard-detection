import { useState, type FormEvent } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  BackLink,
  Decision,
  EmptyList,
  Facts,
  FilterBar,
  History,
  ListTable,
  Missing,
  PageTitle,
  rowLink,
  rowStyle,
  Section,
  Status,
  useFilters,
} from "@/components/workspace/parts";
import { format, formatTime, percent } from "@/lib/format";
import {
  analyst,
  canRun,
  runStates,
  usageOf,
  type Run,
  type RunState,
} from "./records";
import { badRows } from "./datasets";
import { useAnalyst } from "./store";
import { controlStyle } from "./upload";

const resultOf = (run: Run) =>
  run.state === "done"
    ? `${format(run.flagged)} bất thường (${percent(run.flagged, run.rows)})`
    : "Chưa có kết quả";

export function RunListPage() {
  const { runs, datasets } = useAnalyst();
  const filters = useFilters("/analyst/analyses");
  const named = runs.map((run) => ({
    ...run,
    file: datasets.find((d) => d.id === run.datasetId)?.name ?? "",
  }));
  const rows = named.filter(
    (r) =>
      (!filters.state || r.state === filters.state) &&
      filters.matches(r.id, r.purpose, r.file),
  );
  return (
    <>
      <PageTitle
        action={
          <Button asChild size="sm" className="max-md:h-11">
            <Link to="/analyst/analyses/new">
              <Plus />
              Phân tích mới
            </Link>
          </Button>
        }
      >
        Phân tích
      </PageTitle>
      <FilterBar
        filters={filters}
        label="Tìm lần phân tích"
        placeholder="Mã, mục đích hoặc tên tệp"
        options={[
          { label: "Tất cả", count: runs.length },
          ...(Object.keys(runStates) as RunState[]).map((state) => ({
            value: state,
            label: runStates[state].label,
            count: runs.filter((r) => r.state === state).length,
          })),
        ]}
      />
      {rows.length ? (
        <ListTable
          columns={[
            "Phân tích",
            "Số dòng",
            "Kết quả",
            "Trạng thái",
            "Cập nhật",
          ]}
        >
          {rows.map((run) => (
            <TableRow key={run.id} className={rowStyle}>
              <TableCell className="whitespace-normal">
                <Link
                  to="/analyst/analyses/$runId"
                  params={{ runId: run.id }}
                  className={rowLink}
                >
                  {run.purpose || run.file}
                </Link>
                <p className="text-xs break-all text-muted-foreground">
                  {run.id} · {run.file}
                </p>
              </TableCell>
              <TableCell>
                {format(run.rows)}
                <span className="md:hidden"> dòng</span>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {resultOf(run)}
              </TableCell>
              <TableCell>
                <Status {...runStates[run.state]} />
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatTime(run.events[0]!.at)}
              </TableCell>
            </TableRow>
          ))}
        </ListTable>
      ) : (
        <EmptyList
          filtered={runs.length > 0}
          clear={() => filters.update({ q: "", state: undefined })}
        >
          Chưa có lần phân tích nào.
        </EmptyList>
      )}
    </>
  );
}

export function NewRunPage() {
  const { datasets, runs, startRun } = useAnalyst();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { dataset?: string };
  const choices = datasets.filter((d) => canRun(d, runs));
  const [picked, setPicked] = useState(search.dataset);
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState("");
  const dataset = choices.find((d) => d.id === picked) ?? choices[0];
  const { left } = usageOf(runs);
  const enough = !!dataset && dataset.valid <= left;
  function send(event: FormEvent) {
    event.preventDefault();
    if (!dataset) return;
    const id = startRun(dataset, purpose);
    if (!id) {
      setError("Chưa chạy được phân tích. Vui lòng thử lại sau.");
      return;
    }
    void navigate({
      to: "/analyst/analyses/$runId",
      params: { runId: id },
      replace: true,
    });
  }
  return (
    <>
      <BackLink to="/analyst/analyses">Phân tích</BackLink>
      <PageTitle>Phân tích mới</PageTitle>
      {dataset ? (
        <form
          noValidate
          onSubmit={send}
          className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-4"
        >
          <Section
            title="Dữ liệu"
            action={
              <Link
                to="/analyst/datasets/new"
                className="text-sm font-medium text-primary hover:underline"
              >
                Tải tệp khác
              </Link>
            }
          >
            <div className="grid gap-4">
              <div className="grid gap-1.5">
                <label htmlFor="dataset" className="font-medium">
                  Tệp chưa phân tích
                </label>
                <select
                  id="dataset"
                  className={controlStyle + " h-9 max-md:h-11"}
                  value={dataset.id}
                  onChange={(e) => {
                    setPicked(e.target.value);
                    setError("");
                  }}
                >
                  {choices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.source})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="purpose" className="font-medium">
                  Mục đích phân tích (không bắt buộc)
                </label>
                <textarea
                  id="purpose"
                  rows={2}
                  className={controlStyle + " py-2"}
                  placeholder="Ví dụ: rà soát các khoản mua hàng cuối năm"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                />
              </div>
            </div>
          </Section>
          <Section title="Hạn mức">
            <Facts
              items={[
                ["Dòng sẽ phân tích", format(dataset.valid)],
                [
                  "Dòng lỗi bị bỏ qua, không tính",
                  format(badRows(dataset.errors)),
                ],
                ["Hạn mức còn lại", format(left)],
                [
                  "Còn lại sau lần này",
                  enough ? format(left - dataset.valid) : "Không đủ",
                ],
              ]}
            />
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button type="submit" className="min-h-11" disabled={!enough}>
                Phân tích {format(dataset.valid)} dòng
              </Button>
              <p role="alert" className="text-destructive">
                {enough
                  ? error
                  : "Hạn mức còn lại không đủ. Hãy chọn tệp nhỏ hơn hoặc liên hệ chủ doanh nghiệp để nâng gói."}
              </p>
            </div>
          </Section>
        </form>
      ) : (
        <div className="grid justify-items-center gap-4 rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          <p>Mọi tệp đều đã được phân tích. Tải tệp mới lên để tiếp tục.</p>
          <Button asChild>
            <Link to="/analyst/datasets/new">Tải tệp lên</Link>
          </Button>
        </div>
      )}
    </>
  );
}

export function RunPage() {
  const { runId } = useParams({ strict: false }) as { runId?: string };
  const { runs, datasets, cancelRun } = useAnalyst();
  const run = runs.find((r) => r.id === runId);
  if (!run)
    return (
      <Missing to="/analyst/analyses" back="Phân tích">
        Không tìm thấy lần phân tích
      </Missing>
    );
  const dataset = datasets.find((d) => d.id === run.datasetId);
  return (
    <>
      <BackLink to="/analyst/analyses">Phân tích</BackLink>
      <div className="grid gap-2">
        <PageTitle>{run.purpose || "Phân tích " + run.id}</PageTitle>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          <Status {...runStates[run.state]} />
          <span>{run.id}</span>
        </div>
      </div>
      <div className="grid items-start gap-4 @4xl/main:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-4">
          <Section title="Kết quả">
            {run.state === "done" && (
              <>
                <Facts
                  items={[
                    ["Giao dịch được xem xét", format(run.rows)],
                    ["Bất thường", format(run.flagged)],
                    ["Không bất thường", format(run.rows - run.flagged)],
                    ["Tỷ lệ bất thường", percent(run.flagged, run.rows)],
                  ]}
                />
                {run.month && run.flagged > 0 && (
                  <Button asChild className="mt-6 min-h-11">
                    <Link
                      to="/analyst/alerts"
                      search={{ month: String(run.month) }}
                    >
                      Xem {format(run.flagged)} cảnh báo
                    </Link>
                  </Button>
                )}
              </>
            )}
            {run.state === "processing" && (
              <p role="status">
                Đang xử lý {format(run.rows)} dòng. Số dòng này đang được giữ
                trong hạn mức và chỉ tính khi phân tích hoàn tất.
              </p>
            )}
            {(run.state === "failed" || run.state === "cancelled") && (
              <div className="grid justify-items-start gap-4">
                <p>
                  {run.state === "failed"
                    ? "Phân tích chưa hoàn tất."
                    : "Lần phân tích này đã được hủy."}{" "}
                  Không dòng nào bị tính vào hạn mức.
                </p>
                {dataset && canRun(dataset, runs) && (
                  <Button asChild className="min-h-11">
                    <Link
                      to="/analyst/analyses/new"
                      search={{ dataset: dataset.id }}
                    >
                      Phân tích lại
                    </Link>
                  </Button>
                )}
              </div>
            )}
          </Section>
          {dataset && (
            <Section title="Dữ liệu">
              <Facts
                items={[
                  [
                    "Tệp",
                    <Link
                      key="file"
                      to="/analyst/datasets/$datasetId"
                      params={{ datasetId: dataset.id }}
                      className="break-all text-primary hover:underline"
                    >
                      {dataset.name}
                    </Link>,
                  ],
                  ["Loại dữ liệu", dataset.source],
                  ...(dataset.note
                    ? [["Bối cảnh", dataset.note] as [string, string]]
                    : []),
                ]}
              />
            </Section>
          )}
        </div>
        <div className="grid min-w-0 gap-4">
          {run.state === "processing" && (
            <Decision
              title="Quản lý"
              target={run.id}
              choices={[
                {
                  name: "cancel",
                  label: "Hủy phân tích",
                  event: "Hủy phân tích",
                  field: "Lý do hủy (không bắt buộc)",
                  required: false,
                  danger: true,
                },
              ]}
              submit={(_, reason) => cancelRun(run.id, reason)}
              audience={`Thành viên của ${analyst.workspace?.company} sẽ thấy nội dung này.`}
            />
          )}
          <History events={run.events} />
        </div>
      </div>
    </>
  );
}
