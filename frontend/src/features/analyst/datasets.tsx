import { Link, useParams } from "@tanstack/react-router";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  BackLink,
  EmptyList,
  Facts,
  FilterBar,
  ListTable,
  Missing,
  PageTitle,
  rowLink,
  rowStyle,
  Section,
  Status,
  useFilters,
} from "@/components/workspace/parts";
import { format, formatTime } from "@/lib/format";
import { downloadCsv, type RowError } from "./csv";
import { canRun, datasetState, runStates } from "./records";
import { useAnalyst } from "./store";

export function DatasetListPage() {
  const { datasets, runs } = useAnalyst();
  const filters = useFilters("/analyst/datasets");
  const states = [
    ["ready", "Chưa phân tích"],
    ["processing", "Đang phân tích"],
    ["done", "Đã phân tích"],
  ] as const;
  const inState = (state?: string) =>
    datasets.filter((d) => !state || datasetState(d, runs).state === state);
  const rows = inState(filters.state).filter((d) =>
    filters.matches(d.name, d.source, d.id),
  );
  return (
    <>
      <PageTitle
        action={
          <Button asChild size="sm" className="max-md:h-11">
            <Link to="/analyst/datasets/new">
              <Upload />
              Tải tệp lên
            </Link>
          </Button>
        }
      >
        Dữ liệu
      </PageTitle>
      <FilterBar
        filters={filters}
        label="Tìm tệp"
        placeholder="Tên tệp hoặc loại dữ liệu"
        options={[
          { label: "Tất cả", count: datasets.length },
          ...states.map(([value, label]) => ({
            value,
            label,
            count: inState(value).length,
          })),
        ]}
      />
      {rows.length ? (
        <ListTable
          columns={[
            "Tệp",
            "Loại dữ liệu",
            "Dòng hợp lệ",
            "Dòng lỗi",
            "Trạng thái",
            "Tải lên",
          ]}
        >
          {rows.map((d) => (
            <TableRow key={d.id} className={rowStyle}>
              <TableCell className="break-all whitespace-normal">
                <Link
                  to="/analyst/datasets/$datasetId"
                  params={{ datasetId: d.id }}
                  className={rowLink}
                >
                  {d.name}
                </Link>
                <p className="text-xs text-muted-foreground">{d.id}</p>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {d.source}
              </TableCell>
              <TableCell>
                {format(d.valid)}
                <span className="md:hidden"> dòng hợp lệ</span>
              </TableCell>
              <TableCell
                className={
                  d.errors.length
                    ? "font-medium text-destructive"
                    : "text-muted-foreground"
                }
              >
                {format(badRows(d.errors))}
                <span className="md:hidden"> dòng lỗi</span>
              </TableCell>
              <TableCell>
                <Status {...datasetState(d, runs)} />
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatTime(d.at)}
              </TableCell>
            </TableRow>
          ))}
        </ListTable>
      ) : (
        <EmptyList
          filtered={datasets.length > 0}
          clear={() => filters.update({ q: "", state: undefined })}
        >
          Chưa có tệp dữ liệu nào. Tải tệp đầu tiên lên để bắt đầu.
        </EmptyList>
      )}
    </>
  );
}

/** One row can have several errors. */
export const badRows = (errors: RowError[]) =>
  new Set(errors.map((e) => e.row)).size;
const shown = 20;
export function ErrorTable({
  errors,
  name,
}: {
  errors: RowError[];
  name: string;
}) {
  return (
    <div className="grid gap-4">
      <ListTable columns={["Dòng", "Cột", "Lỗi"]}>
        {errors.slice(0, shown).map((e) => (
          <TableRow key={e.row + e.column + e.message} className={rowStyle}>
            <TableCell className="font-medium">
              <span className="md:hidden">Dòng </span>
              {format(e.row)}
            </TableCell>
            <TableCell className="text-muted-foreground">{e.column}</TableCell>
            <TableCell className="whitespace-normal">{e.message}</TableCell>
          </TableRow>
        ))}
      </ListTable>
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          className="max-md:h-11"
          onClick={() =>
            downloadCsv("loi-" + name.replace(/\.\w+$/, "") + ".csv", [
              ["Dòng", "Cột", "Lỗi"],
              ...errors.map((e) => [e.row, e.column, e.message]),
            ])
          }
        >
          <Download />
          Tải danh sách lỗi
        </Button>
        {errors.length > shown && (
          <p className="text-muted-foreground">
            Đang hiện {shown} trên {format(errors.length)} lỗi.
          </p>
        )}
      </div>
    </div>
  );
}

export function DatasetPage() {
  const { datasetId } = useParams({ strict: false }) as { datasetId?: string };
  const { datasets, runs } = useAnalyst();
  const dataset = datasets.find((d) => d.id === datasetId);
  if (!dataset)
    return (
      <Missing to="/analyst/datasets" back="Dữ liệu">
        Không tìm thấy tệp
      </Missing>
    );
  const history = runs.filter((r) => r.datasetId === dataset.id);
  const bad = badRows(dataset.errors);
  return (
    <>
      <BackLink to="/analyst/datasets">Dữ liệu</BackLink>
      <div className="grid gap-2 break-words">
        <PageTitle
          action={
            canRun(dataset, runs) && (
              <Button asChild size="sm" className="max-md:h-11">
                <Link
                  to="/analyst/analyses/new"
                  search={{ dataset: dataset.id }}
                >
                  Phân tích tệp này
                </Link>
              </Button>
            )
          }
        >
          {dataset.name}
        </PageTitle>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
          <Status {...datasetState(dataset, runs)} />
          <span>{dataset.id}</span>
        </div>
      </div>
      <div className="grid items-start gap-4 @4xl/main:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-4">
          <Section title="Thông tin tệp">
            <Facts
              items={[
                ["Loại dữ liệu", dataset.source],
                ["Dòng hợp lệ", format(dataset.valid)],
                ["Dòng lỗi", format(bad)],
                ["Người tải lên", dataset.by],
                ["Thời gian", formatTime(dataset.at)],
                ...(dataset.note
                  ? [["Bối cảnh", dataset.note] as [string, string]]
                  : []),
              ]}
            />
          </Section>
          {bad > 0 && (
            <Section title="Dòng lỗi">
              <p className="mb-4 text-muted-foreground">
                Các dòng này bị bỏ qua khi phân tích và không tính vào hạn mức.
                Muốn đưa vào, hãy sửa trong tệp gốc rồi tải lên lại.
              </p>
              <ErrorTable errors={dataset.errors} name={dataset.name} />
            </Section>
          )}
        </div>
        <Section title="Các lần phân tích">
          {history.length ? (
            <ul className="-my-3 divide-y">
              {history.map((run) => (
                <li
                  key={run.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <Link
                    to="/analyst/analyses/$runId"
                    params={{ runId: run.id }}
                    className="font-medium text-primary hover:underline"
                  >
                    {run.id}
                  </Link>
                  <Status {...runStates[run.state]} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Chưa phân tích lần nào.</p>
          )}
        </Section>
      </div>
    </>
  );
}
