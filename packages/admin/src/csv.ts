type Cell = string | number | boolean | null | undefined;

/** The columns of a file: each heading with the value of a row. */
export type CsvColumns<T> = Readonly<Record<string, (row: T) => Cell>>;

function escapeCell(value: Cell): string {
  if (typeof value !== "string") return String(value ?? "");
  // A spreadsheet would run text that starts like a formula.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv<T>(rows: readonly T[], columns: CsvColumns<T>): string {
  const lines = [
    Object.keys(columns),
    ...rows.map((row) => Object.values(columns).map((cell) => cell(row))),
  ];
  return lines.map((line) => line.map(escapeCell).join(",")).join("\r\n");
}

/** Saves content as a file of the user. */
export function downloadFile(name: string, content: Blob) {
  const url = URL.createObjectURL(content);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** Excel only reads a file as UTF-8 when it starts with a byte order mark. */
const BYTE_ORDER_MARK = new Uint8Array([0xef, 0xbb, 0xbf]);

/** Saves rows as a CSV file. For a whole list, read it with loadAllPages first. */
export function downloadCsv<T>(name: string, rows: readonly T[], columns: CsvColumns<T>) {
  downloadFile(name, new Blob([BYTE_ORDER_MARK, toCsv(rows, columns)], { type: "text/csv" }));
}
