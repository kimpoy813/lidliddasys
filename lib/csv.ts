export function csvCell(value: string | number | boolean | undefined | null): string {
  const text = value === undefined || value === null ? "" : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function csvRow(values: Array<string | number | boolean | undefined | null>): string {
  return values.map(csvCell).join(",");
}

export function csvResponse(filename: string, rows: string[]): Response {
  const body = `﻿${rows.join("\r\n")}\r\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
