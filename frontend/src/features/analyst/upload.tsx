import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BackLink, PageTitle, Section } from "@/components/workspace/parts";
import { format, formatTime } from "@/lib/format";
import {
  checkRows,
  fields,
  parseCsv,
  suggestMapping,
  type Mapping,
  type Table as Csv,
} from "./csv";
import { badRows, ErrorTable } from "./datasets";
import { sources, type Source } from "./records";
import { useAnalyst } from "./store";

export const controlStyle =
  "w-full rounded-md border border-input bg-background px-3 text-base shadow-xs aria-invalid:border-destructive md:text-sm";
type Loaded = { name: string; content: string; table: Csv };

export function UploadPage() {
  const { datasets, saveDataset } = useAnalyst();
  const navigate = useNavigate();
  const [source, setSource] = useState<Source>(sources[0]);
  const [note, setNote] = useState("");
  const [file, setFile] = useState<Loaded>();
  const [mapping, setMapping] = useState<Mapping>();
  const [fileError, setFileError] = useState("");
  const [saveError, setSaveError] = useState("");
  // A slow read of an earlier file must not replace a newer choice.
  const latest = useRef(0);

  async function choose(picked?: File) {
    const turn = ++latest.current;
    setFile(undefined);
    setMapping(undefined);
    setFileError("");
    setSaveError("");
    if (!picked) return;
    if (/\.xlsx?$/i.test(picked.name)) {
      // TODO(API): datasets.excel - Read Excel sheets on the server and return their columns
      setFileError(
        "Chưa đọc được tệp Excel. Hãy lưu thành CSV UTF-8 rồi chọn lại.",
      );
      return;
    }
    if (!/\.csv$/i.test(picked.name)) {
      setFileError("Chọn tệp có đuôi .csv.");
      return;
    }
    try {
      const content = await picked.text();
      if (turn !== latest.current) return;
      const table = parseCsv(content);
      if (!table.rows.length) {
        setFileError("Tệp chưa có dòng dữ liệu nào. Hãy chọn tệp khác.");
        return;
      }
      setFile({ name: picked.name, content, table });
      setMapping(suggestMapping(table.header));
    } catch {
      if (turn === latest.current)
        setFileError("Chưa mở được tệp này. Hãy thử chọn lại.");
    }
  }
  const missing = mapping && fields.filter(({ key }) => mapping[key] < 0);
  const columns = mapping ? Object.values(mapping).filter((i) => i >= 0) : [];
  const shared = new Set(columns).size < columns.length;
  const ready = !!mapping && !missing?.length && !shared;
  const result = useMemo(
    () =>
      file && mapping && ready ? checkRows(file.table, mapping) : undefined,
    [file, mapping, ready],
  );
  const repeat = file && datasets.find((d) => d.content === file.content);

  function save() {
    if (!file || !result) return;
    const id = saveDataset({
      name: file.name,
      source,
      note: note.trim(),
      valid: result.valid,
      errors: result.errors,
      content: file.content,
    });
    if (!id) {
      setSaveError("Chưa lưu được tệp. Vui lòng thử lại sau.");
      return;
    }
    void navigate({
      to: "/analyst/analyses/new",
      search: { dataset: id },
      replace: true,
    });
  }
  return (
    <>
      <BackLink to="/analyst/datasets">Dữ liệu</BackLink>
      <PageTitle>Tải tệp lên</PageTitle>
      <div className="grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-4">
        <Section title="Tệp dữ liệu">
          <div className="grid gap-4">
            <div className="grid gap-4 @2xl/main:grid-cols-2">
              <div className="grid content-start gap-1.5">
                <label htmlFor="source" className="font-medium">
                  Loại dữ liệu
                </label>
                <select
                  id="source"
                  className={controlStyle + " h-9 max-md:h-11"}
                  value={source}
                  onChange={(e) => setSource(e.target.value as Source)}
                >
                  {sources.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div className="grid content-start gap-1.5">
                <label htmlFor="file" className="font-medium">
                  Tệp CSV
                </label>
                <Input
                  id="file"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="max-md:h-11"
                  aria-invalid={!!fileError}
                  aria-describedby="file-error"
                  onChange={(e) => void choose(e.target.files?.[0])}
                />
                <p
                  id="file-error"
                  role="alert"
                  className="text-destructive empty:hidden"
                >
                  {fileError}
                </p>
              </div>
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="note" className="font-medium">
                Bối cảnh kinh doanh (không bắt buộc)
              </label>
              <textarea
                id="note"
                rows={2}
                className={controlStyle + " py-2"}
                placeholder="Ví dụ: tháng này có đợt nhập hàng cho dịp Tết"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            {repeat && (
              <p className="rounded-md bg-[#fff4e0] p-3 text-[#6b4000]">
                Tệp này giống hệt{" "}
                <Link
                  to="/analyst/datasets/$datasetId"
                  params={{ datasetId: repeat.id }}
                  className="font-medium underline"
                >
                  {repeat.name}
                </Link>{" "}
                đã tải lên lúc {formatTime(repeat.at)}. Phân tích lại sẽ tính
                thêm vào hạn mức.
              </p>
            )}
          </div>
        </Section>
        {file && mapping && (
          <>
            <Section title="Xem trước">
              <div className="overflow-x-auto rounded-lg border">
                <Table className="tabular-nums">
                  <TableHeader className="bg-muted">
                    <TableRow>
                      {file.table.header.map((name, i) => (
                        <TableHead key={i} className="px-4">
                          {name || `Cột ${i + 1}`}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {file.table.rows.slice(0, 5).map((row, i) => (
                      <TableRow key={i}>
                        {file.table.header.map((_, j) => (
                          <TableCell key={j} className="px-4">
                            {row[j]}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Section>
            <Section title="Ghép cột">
              <p className="mb-4 text-muted-foreground">
                Kiểm tra lại cột đã được gợi ý cho từng thông tin.
              </p>
              <div className="grid gap-4 @2xl/main:grid-cols-2">
                {fields.map(({ key, label }) => (
                  <div key={key} className="grid content-start gap-1.5">
                    <label htmlFor={"map-" + key} className="font-medium">
                      {label}
                    </label>
                    <select
                      id={"map-" + key}
                      className={controlStyle + " h-9 max-md:h-11"}
                      value={mapping[key]}
                      aria-invalid={mapping[key] < 0}
                      onChange={(e) =>
                        setMapping({
                          ...mapping,
                          [key]: Number(e.target.value),
                        })
                      }
                    >
                      <option value={-1}>Chọn cột</option>
                      {file.table.header.map((name, i) => (
                        <option key={i} value={i}>
                          {name || `Cột ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <p role="status" className="mt-4 text-destructive empty:hidden">
                {missing?.length
                  ? "Còn thiếu cột cho: " +
                    missing.map((f) => f.label).join(", ") +
                    "."
                  : shared
                    ? "Mỗi thông tin cần một cột riêng."
                    : ""}
              </p>
            </Section>
          </>
        )}
        {file && result && (
          <Section title="Kết quả kiểm tra">
            <div className="grid gap-4">
              <p role="status">
                <b className="font-medium">{format(result.valid)}</b> dòng hợp
                lệ, <b className="font-medium">{badRows(result.errors)}</b> dòng
                lỗi.
              </p>
              {result.repeated > 0 && (
                <p className="rounded-md bg-[#fff4e0] p-3 text-[#6b4000]">
                  {result.repeated} dòng trùng ngày, đối tác và số tiền với một
                  dòng khác nhưng có mã riêng. Các dòng này được giữ lại để phân
                  tích vì có thể là thanh toán hai lần.
                </p>
              )}
              {result.errors.length > 0 && (
                <>
                  <p className="text-muted-foreground">
                    Dòng lỗi sẽ bị bỏ qua. Bạn có thể lưu luôn, hoặc sửa tệp rồi
                    chọn lại.
                  </p>
                  <ErrorTable errors={result.errors} name={file.name} />
                </>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  className="min-h-11"
                  disabled={!result.valid}
                  onClick={save}
                >
                  Lưu {format(result.valid)} dòng hợp lệ
                </Button>
                <p role="alert" className="text-destructive">
                  {saveError}
                </p>
              </div>
            </div>
          </Section>
        )}
      </div>
    </>
  );
}
