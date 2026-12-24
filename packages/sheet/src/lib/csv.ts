import { createSheet, type SheetModel } from './model.ts';
import { cellsOf, formatAddress, type CellRange } from './reference.ts';
import { toText, type CellValue } from './value.ts';

/** A quoted field starting just after its opening quote at `start`: its text and the index after its closing quote. */
function readQuoted(text: string, start: number): { field: string; end: number } {
  let field = '';
  let index = start;
  while (index < text.length) {
    const char = text[index];
    if (char !== '"') {
      field += char;
      index++;
    } else if (text[index + 1] === '"') {
      field += '"';
      index += 2;
    } else {
      return { field, end: index + 1 };
    }
  }
  return { field, end: index };
}

/** Reads delimited text (RFC 4180 quoting) into rows of fields. */
export function parseDelimited(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    if (char === '"' && field === '') {
      const quoted = readQuoted(text, index + 1);
      field = quoted.field;
      index = quoted.end;
      continue;
    }
    index++;
    if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      index += char === '\r' && text[index] === '\n' ? 1 : 0;
      rows.push([...row, field]);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) {
    rows.push([...row, field]);
  }
  return rows;
}

const quote = (field: string, delimiter: string): string =>
  field.includes(delimiter) || /["\r\n]/.test(field) || /^\s|\s$/.test(field)
    ? `"${field.replaceAll('"', '""')}"`
    : field;

/** Writes rows of fields as delimited text, quoting only where needed. */
export const formatDelimited = (rows: readonly (readonly string[])[], delimiter = ','): string =>
  rows.map((row) => row.map((field) => quote(field, delimiter)).join(delimiter)).join('\r\n');

const shown = (value: CellValue): string => {
  const text = toText(value);
  return typeof text === 'string' ? text : text.code;
};

export interface ExportOptions {
  /** Write formulas as typed rather than their values. @defaultValue `false` */
  readonly formulas?: boolean;
  /** @defaultValue `','` */
  readonly delimiter?: string;
  /** @defaultValue everything up to the last filled cell */
  readonly range?: CellRange;
}

/** The sheet, or a range of it, as CSV. */
export function toCSV(
  sheet: SheetModel,
  { formulas = false, delimiter = ',', range }: ExportOptions = {},
): string {
  const extent = sheet.extent();
  const area = range ?? (extent && { start: { row: 0, column: 0 }, end: extent });
  if (!area) {
    return '';
  }
  const rows: string[][] = [];
  for (const address of cellsOf(area)) {
    const index = address.row - area.start.row;
    rows[index] ??= [];
    rows[index].push(formulas ? sheet.input(address) : shown(sheet.get(address)));
  }
  return formatDelimited(rows, delimiter);
}

/** A sheet of CSV's rows, each field read as if typed. */
export function fromCSV(
  text: string,
  { delimiter = ',', rows, columns }: { delimiter?: string; rows?: number; columns?: number } = {},
): SheetModel {
  const data = parseDelimited(text, delimiter);
  const cells: Record<string, string> = {};
  for (const [row, fields] of data.entries()) {
    for (const [column, field] of fields.entries()) {
      if (field !== '') {
        cells[formatAddress({ row, column })] = field;
      }
    }
  }
  return createSheet({
    rows: Math.max(rows ?? 100, data.length),
    columns: Math.max(columns ?? 26, ...data.map((fields) => fields.length)),
    cells,
  });
}
