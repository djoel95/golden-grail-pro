export function escapeCsvCell(value: string | number | boolean | null | undefined) {
  const s = value == null ? "" : String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export function toCsv(rows: string[][]) {
  return rows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
}
