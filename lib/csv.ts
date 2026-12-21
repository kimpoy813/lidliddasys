export function csvCell(value: string | number | boolean | undefined | null): string {
  let text = value === undefined || value === null ? "" : String(value);
  // Spreadsheet formula injection: complaint titles and other resident-typed
  // text land in exports that staff open in Excel or Sheets, where a cell
  // beginning with =, +, -, @ (optionally after whitespace or a tab) runs as
  // a formula. Prefixing a text cell with an apostrophe forces it to be read
  // as text. Genuine numbers stay numeric and are not prefixed.
  if (typeof value === "string" && /^[ \t\r]*[=+\-@|%]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}`;
  }
  return text;
}

export function csvRow(values: Array<string | number | boolean | undefined | null>): string {
  return values.map(csvCell).join(",");
}

export function csvResponse(filename: string, rows: string[]): Response {
  const body = `\uFEFF${rows.join("\r\n")}\r\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
