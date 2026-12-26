import type { Cell, Row } from "./api";

function toField(value: Cell): string {
  if (value === null) return "";
  let text = String(value);
  // A spreadsheet would run text that starts like a formula. The apostrophe makes it plain text.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(columns: string[], rows: Row[]): string {
  const lines = [columns, ...rows.map((row) => columns.map((name) => row[name]))];
  return lines.map((line) => `${line.map(toField).join(",")}\r\n`).join("");
}

export function downloadCsv(name: string, csv: string) {
  // The byte order mark makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name.replace(/[\\/:*?"<>|]/g, "_")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
