export const fields = [
  {
    key: "id",
    label: "Mã giao dịch hoặc chứng từ",
    hints: ["ma giao dich", "ma chung tu", "so chung tu", "ma", "id"],
  },
  { key: "date", label: "Ngày", hints: ["ngay", "thoi gian", "date"] },
  {
    key: "party",
    label: "Đối tác hoặc người nhận",
    hints: ["doi tac", "nguoi nhan", "nha cung cap", "khach hang", "nhan vien"],
  },
  {
    key: "amount",
    label: "Số tiền",
    hints: ["so tien", "thanh tien", "gia tri", "amount"],
  },
] as const;
export type Field = (typeof fields)[number]["key"];
/** Column index for each field. -1 means not chosen yet. */
export type Mapping = Record<Field, number>;
export type RowError = { row: number; column: string; message: string };
export type Table = { header: string[]; rows: string[][] };

export function parseCsv(text: string): Table {
  const source = text.replace(/^\uFEFF/, "");
  const first = source.slice(0, (source + "\n").indexOf("\n"));
  const count = (mark: string) => first.split(mark).length;
  const separator = [",", ";", "\t"].sort((a, b) => count(b) - count(a))[0]!;
  const lines: string[][] = [];
  let line: string[] = [],
    cell = "",
    quoted = false;
  const endCell = () => {
    line.push(cell.trim());
    cell = "";
  };
  const endLine = () => {
    endCell();
    lines.push(line);
    line = [];
  };
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') {
        cell += c;
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === separator) endCell();
    else if (c === "\n") endLine();
    else if (c !== "\r") cell += c;
  }
  if (cell || line.length) endLine();
  const [header = [], ...rows] = lines;
  // Trailing blank lines are not data.
  while (rows.length && rows[rows.length - 1]!.every((value) => !value))
    rows.pop();
  return { header, rows };
}

/** Lowercase, without Vietnamese marks or punctuation. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function suggestMapping(header: string[]): Mapping {
  const names = header.map(plain);
  const used = new Set<number>();
  const pick = (hints: readonly string[]) => {
    for (const same of [true, false])
      for (const hint of hints) {
        const index = names.findIndex(
          (name, i) =>
            !used.has(i) &&
            (same ? name === hint : hint.length > 2 && name.includes(hint)),
        );
        if (index >= 0) {
          used.add(index);
          return index;
        }
      }
    return -1;
  };
  return Object.fromEntries(
    fields.map(({ key, hints }) => [key, pick(hints)]),
  ) as Mapping;
}

/** Reads 1.250.000, 1,250,000.50 and 1250000. Returns NaN otherwise. */
export function parseAmount(text: string) {
  const value = text.replace(/\s|₫|đ|vnd/gi, "");
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(value))
    return Number(value.replaceAll(".", "").replace(",", "."));
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(value))
    return Number(value.replaceAll(",", ""));
  if (/^-?\d+([.,]\d+)?$/.test(value)) return Number(value.replace(",", "."));
  return NaN;
}
/** Returns YYYY-MM-DD, or nothing when the day does not exist. */
export function parseDate(text: string) {
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s|$)/.exec(text);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[\sT]|$)/.exec(text);
  const [y, m, d] = local
    ? [local[3], local[2], local[1]]
    : iso
      ? [iso[1], iso[2], iso[3]]
      : [];
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return date.getUTCMonth() === Number(m) - 1 && date.getUTCDate() === Number(d)
    ? date.toISOString().slice(0, 10)
    : undefined;
}

export function checkRows({ header, rows }: Table, mapping: Mapping) {
  const errors: RowError[] = [];
  const ids = new Map<string, number>();
  const payments = new Map<string, number>();
  let valid = 0,
    repeated = 0;
  rows.forEach((cells, index) => {
    // Row 1 holds the column names.
    const row = index + 2;
    const before = errors.length;
    const value = (key: Field) => cells[mapping[key]] ?? "";
    const fail = (key: Field, message: string) =>
      errors.push({ row, column: header[mapping[key]] ?? "", message });
    for (const { key } of fields)
      if (!value(key)) fail(key, "Ô này đang trống.");
    const id = value("id"),
      date = parseDate(value("date")),
      amount = parseAmount(value("amount"));
    if (value("date") && !date)
      fail("date", "Ngày không đọc được. Dùng dạng 31/12/2026.");
    if (value("amount") && Number.isNaN(amount))
      fail("amount", "Số tiền không đọc được. Dùng dạng 1250000.");
    const earlier = id && ids.get(id);
    if (earlier) fail("id", `Mã này đã có ở dòng ${earlier}.`);
    else if (id) ids.set(id, row);
    if (errors.length > before) return;
    valid++;
    // Different codes with the same payment stay in, because they may matter.
    const payment = [date, amount, plain(value("party"))].join("|");
    const times = payments.get(payment) ?? 0;
    if (times) repeated++;
    payments.set(payment, times + 1);
  });
  return { valid, errors, repeated };
}

const cellText = (value: string | number) => {
  const text = String(value);
  // A leading formula character would run when a spreadsheet opens the file.
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
};
export const toCsv = (rows: (string | number)[][]) =>
  // The mark lets Excel read Vietnamese correctly.
  "\uFEFF" + rows.map((row) => row.map(cellText).join(",")).join("\r\n");
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(
    new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}
