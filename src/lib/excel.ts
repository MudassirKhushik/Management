// src/lib/excel.ts
// Writes a simple Excel file: one or more sheets, each a table with a coloured
// heading row and, if wanted, a total row. Numbers and dates are real numbers and
// dates, so they can be added up and sorted in Excel.

import { strToU8, zipSync } from "fflate";

export type ExcelColumn<T> = {
  name: string;
  value: (row: T) => string | number | null | undefined;
  type?: "text" | "money" | "number" | "date" | "rate"; // a date is "YYYY-MM-DD"; a rate keeps all its decimals
  total?: boolean; // add this column up in the last row
};
type Cell = { value: string | number | null | undefined; type: NonNullable<ExcelColumn<unknown>["type"]> };
export type ExcelSheet = { name: string; columns: string[]; rows: Cell[][]; bold: Set<number>; totals: boolean };

export function excelSheet<T>(name: string, rows: T[], columns: ExcelColumn<T>[], boldRow?: (row: T) => boolean): ExcelSheet {
  const cells = rows.map((row) => columns.map((c) => ({ value: c.value(row), type: c.type ?? "text" })));
  const bold = new Set(rows.flatMap((row, i) => (boldRow?.(row) ? [i] : [])));
  const totals = rows.length > 0 && columns.some((c) => c.total);
  if (totals) {
    bold.add(cells.length);
    cells.push(
      columns.map((c, i) => ({
        type: c.total ? (c.type ?? "text") : "text",
        value: c.total ? rows.reduce((sum, row) => sum + (Number(c.value(row)) || 0), 0) : i === 0 ? "Total" : null,
      }))
    );
  }
  return { name, columns: columns.map((c) => c.name), rows: cells, bold, totals };
}

// Characters that XML does not allow would make Excel refuse the file.
const xml = (text: string) =>
  text
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function letter(index: number): string {
  return (index >= 26 ? letter(Math.floor(index / 26) - 1) : "") + String.fromCharCode(65 + (index % 26));
}

// Excel counts days from 30 December 1899.
const dayNumber = (date: string) => Math.round((Date.parse(date.slice(0, 10)) - Date.UTC(1899, 11, 30)) / 86_400_000);

const TYPES = ["text", "money", "number", "date", "rate"] as const;
const STYLE_HEAD = 1;
const styleOf = (type: Cell["type"], bold: boolean) => 2 + TYPES.indexOf(type) + (bold ? TYPES.length : 0);

function cellXml({ value, type }: Cell, ref: string, bold: boolean): string {
  const s = ` s="${styleOf(type, bold)}"`;
  if (value === null || value === undefined || value === "") return `<c r="${ref}"${s}/>`;
  if (type === "date" && typeof value === "string") return `<c r="${ref}"${s}><v>${dayNumber(value)}</v></c>`;
  if (typeof value === "number") return `<c r="${ref}"${s}><v>${type === "money" ? Number(value.toFixed(2)) : value}</v></c>`;
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
}

const shownLength = ({ value, type }: Cell) =>
  type === "date" ? 11 : typeof value === "number" ? value.toLocaleString("en-US", { minimumFractionDigits: type === "money" ? 2 : 0 }).length : String(value ?? "").length;

function sheetXml({ columns, rows, bold, totals }: ExcelSheet): string {
  const widths = columns.map((name, i) => Math.min(45, Math.max(name.length + 4, ...rows.slice(0, 500).map((r) => shownLength(r[i]) + 2), 8)));
  const head = columns.map((name, i) => `<c r="${letter(i)}1" s="${STYLE_HEAD}" t="inlineStr"><is><t>${xml(name)}</t></is></c>`).join("");
  const body = rows.map((row, r) => `<row r="${r + 2}">${row.map((cell, i) => cellXml(cell, `${letter(i)}${r + 2}`, bold.has(r))).join("")}</row>`).join("");
  const lastFiltered = rows.length + 1 - (totals ? 1 : 0); // the total stays in place when sorting
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData><row r="1">${head}</row>${body}</sheetData>${rows.length ? `<autoFilter ref="A1:${letter(columns.length - 1)}${lastFiltered}"/>` : ""}</worksheet>`;
}

function stylesXml(accent: string): string {
  // Order of the cell styles: plain, heading, then one per type, then the same in bold.
  const formats = [0, 4, 3, 164, 0]; // same order as TYPES: text, #,##0.00, #,##0, date, rate
  const styles = [0, 1].flatMap((bold) =>
    formats.map((f) => `<xf numFmtId="${f}" fontId="${bold}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>`)
  );
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="d\\ mmm\\ yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF${accent.slice(1).toUpperCase()}"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${2 + styles.length}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>${styles.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}

// `accent` is "#rrggbb", dark enough for white text.
export function excelFile(sheets: ExcelSheet[], accent: string): Uint8Array {
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const ids = sheets.map((_, i) => i + 1);
  const files: Record<string, string> = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ids.map((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${sheets.map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ids.map((n) => `<Relationship Id="rId${n}" Type="${rel}/worksheet" Target="worksheets/sheet${n}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": stylesXml(accent),
  };
  sheets.forEach((s, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(s)));
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])));
}
