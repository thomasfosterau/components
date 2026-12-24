const ERROR_CODES = ['#REF!', '#DIV/0!', '#VALUE!', '#NAME?', '#CIRC!', '#N/A', '#NUM!'] as const;

/** The error codes a cell can show, as spreadsheets spell them. */
export type ErrorCode = (typeof ERROR_CODES)[number];

export const isErrorCode = (text: string): text is ErrorCode =>
  ERROR_CODES.some((code) => code === text);

/** A formula's failure, shown in its cell and passed on to the formulas that read it. */
export class CellError {
  readonly code: ErrorCode;
  constructor(code: ErrorCode) {
    this.code = code;
  }
}

/** A date, held as a spreadsheet serial number: days since 30 December 1899. */
export class DateValue {
  readonly serial: number;
  constructor(serial: number) {
    this.serial = serial;
  }

  static fromParts(year: number, month: number, day: number): DateValue {
    return new DateValue((Date.UTC(year, month - 1, day) - EPOCH) / DAY);
  }

  toDate(): Date {
    return new Date(EPOCH + Math.round(this.serial * DAY));
  }
}

const DAY = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30);

/** What a cell holds once computed; `null` is empty. */
export type CellValue = number | string | boolean | DateValue | CellError | null;

export const isError = (value: unknown): value is CellError => value instanceof CellError;

/** A value as a number, the way arithmetic reads it: empty is 0, text that isn't a number is `#VALUE!`. */
export function toNumber(value: CellValue): number | CellError {
  if (value === null) {
    return 0;
  }
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (value instanceof DateValue) {
    return value.serial;
  }
  if (value instanceof CellError) {
    return value;
  }
  const number = Number(value.trim());
  return value.trim() === '' || Number.isNaN(number) ? new CellError('#VALUE!') : number;
}

export function toText(value: CellValue): string | CellError {
  if (value === null) {
    return '';
  }
  if (value instanceof CellError) {
    return value;
  }
  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }
  if (value instanceof DateValue) {
    return value.toDate().toISOString().slice(0, 10);
  }
  return String(value);
}

export function toBoolean(value: CellValue): boolean | CellError {
  if (typeof value === 'boolean' || value instanceof CellError) {
    return value;
  }
  if (typeof value === 'string') {
    const upper = value.trim().toUpperCase();
    return upper === 'TRUE' ? true : upper === 'FALSE' ? false : new CellError('#VALUE!');
  }
  const number = toNumber(value);
  return isError(number) ? number : number !== 0;
}

/** How a typed entry is read: a formula, a number, a boolean or text. A leading `'` keeps the rest as text. */
export function parseInput(input: string): { formula: string } | { value: CellValue } {
  if (input.startsWith('=') && input.length > 1) {
    return { formula: input.slice(1) };
  }
  if (input.startsWith("'")) {
    return { value: input.slice(1) };
  }
  const trimmed = input.trim();
  if (trimmed === '') {
    return { value: null };
  }
  const upper = trimmed.toUpperCase();
  if (upper === 'TRUE' || upper === 'FALSE') {
    return { value: upper === 'TRUE' };
  }
  const number = Number(trimmed);
  return { value: Number.isNaN(number) ? input : number };
}
