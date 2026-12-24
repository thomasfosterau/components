/** A cell's position, counted from 0: `{ row: 1, column: 1 }` is B2. */
export interface Address {
  readonly row: number;
  readonly column: number;
}

/** A rectangle of cells, `start` at its top left and `end` at its bottom right. */
export interface CellRange {
  readonly start: Address;
  readonly end: Address;
}

/** `0` → `A`, `25` → `Z`, `26` → `AA`. */
export function columnName(index: number): string {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCodePoint(65 + ((n - 1) % 26)) + name;
  }
  return name;
}

/** `A` → `0`, `AA` → `26`; case-insensitive. */
export function columnIndex(name: string): number {
  let index = 0;
  for (const letter of name.toUpperCase()) {
    index = index * 26 + (letter.codePointAt(0) ?? 65) - 64;
  }
  return index - 1;
}

const addressPattern = /^\$?([A-Za-z]{1,3})\$?([1-9]\d{0,6})$/;

/** Reads `B2` or `$B$2`; `undefined` for anything else. */
export function parseAddress(text: string): Address | undefined {
  const match = addressPattern.exec(text.trim());
  if (!match?.[1] || !match[2]) {
    return undefined;
  }
  return { row: Number(match[2]) - 1, column: columnIndex(match[1]) };
}

export const formatAddress = ({ row, column }: Address): string =>
  `${columnName(column)}${row + 1}`;

/** The range with corners `a` and `b`, in either order. */
export const rangeOf = (a: Address, b: Address): CellRange => ({
  start: { row: Math.min(a.row, b.row), column: Math.min(a.column, b.column) },
  end: { row: Math.max(a.row, b.row), column: Math.max(a.column, b.column) },
});

/** Reads `B2:D10` or a single `B2`; `undefined` for anything else. */
export function parseRange(text: string): CellRange | undefined {
  const [first = '', second, ...rest] = text.split(':');
  const start = parseAddress(first);
  const end = second === undefined ? start : parseAddress(second);
  return start && end && rest.length === 0 ? rangeOf(start, end) : undefined;
}

export const formatRange = ({ start, end }: CellRange): string =>
  start.row === end.row && start.column === end.column
    ? formatAddress(start)
    : `${formatAddress(start)}:${formatAddress(end)}`;

export const rangeSize = ({ start, end }: CellRange): { rows: number; columns: number } => ({
  rows: end.row - start.row + 1,
  columns: end.column - start.column + 1,
});

export const inRange = ({ start, end }: CellRange, { row, column }: Address): boolean =>
  row >= start.row && row <= end.row && column >= start.column && column <= end.column;

/**
 * Every address in the range, row by row.
 *
 * @yields Each address, left to right along a row, then the next row.
 */
export function* cellsOf({ start, end }: CellRange): Generator<Address> {
  for (let row = start.row; row <= end.row; row++) {
    for (let column = start.column; column <= end.column; column++) {
      yield { row, column };
    }
  }
}
