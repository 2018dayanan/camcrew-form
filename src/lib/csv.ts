const INJECTION_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escape one CSV cell.
 * - Prefix values that spreadsheets would treat as formulas to block CSV injection.
 * - Quote cells that contain separators, quotes or newlines.
 */
export function csvCell(value: unknown): string {
  let text =
    value === null || value === undefined
      ? ""
      : typeof value === "boolean"
        ? value
          ? "yes"
          : "no"
        : String(value);

  // Neutralise formula injection before quoting.
  if (INJECTION_PREFIX.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) lines.push(row.map(csvCell).join(","));
  return lines.join("\r\n");
}

/** users-YYYY-MM-DD.csv (UTC date). */
export function csvFileName(prefix = "users", date = new Date()): string {
  const iso = date.toISOString().slice(0, 10);
  return `${prefix}-${iso}.csv`;
}

/** BOM so Excel opens UTF-8 files correctly. */
export const CSV_BOM = "\uFEFF";
