export function csvEscape(value: unknown) {
  let s = String(value ?? "");
  // Neutralize spreadsheet formula injection: prefix dangerous leading chars.
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toCsv(
  columns: string[],
  rows: (string | number | null | undefined)[][],
) {
  const lines = [columns.map(csvEscape).join(",")];
  for (const row of rows) {
    lines.push(row.map(csvEscape).join(","));
  }
  return lines.join("\n");
}
