import type { ErrorCode } from './value.ts';

/** Every string a `Sheet` shows or announces, with English defaults. */
export interface SheetLabels {
  /** The name box, which shows and jumps to a reference. */
  readonly nameBoxLabel: string;
  readonly formulaBarLabel: string;
  /** The corner cell, which heads the column of row numbers. */
  readonly rowHeaderLabel: string;
  /** Each error code spelled out, as a cell holding it is named. */
  readonly errorLabels: Readonly<Record<ErrorCode, string>>;
  /** A cell's description: its reference, and its formula when it has one. */
  readonly cellDescription: (ref: string, formula: string | undefined) => string;
  /** Announced when a selection grows past one cell. */
  readonly selectionLabel: (start: string, end: string, cells: number) => string;
  /** Announced, politely, after an edit. */
  readonly editedLabel: (ref: string, value: string) => string;
  readonly resizeColumnLabel: (column: string) => string;
}

export const defaultLabels: SheetLabels = {
  nameBoxLabel: 'Cell reference',
  formulaBarLabel: 'Formula',
  rowHeaderLabel: 'Row',
  errorLabels: {
    '#REF!': 'Invalid reference',
    '#DIV/0!': 'Division by zero',
    '#VALUE!': 'Wrong type of value',
    '#NAME?': 'Unknown name or formula error',
    '#CIRC!': 'Circular reference',
    '#N/A': 'Value not found',
    '#NUM!': 'Number out of range',
  },
  cellDescription: (ref, formula) => (formula === undefined ? ref : `${ref}. Formula: ${formula}`),
  selectionLabel: (start, end, cells) => `${start} to ${end} selected, ${cells} cells`,
  editedLabel: (ref, value) => `${ref}: ${value}`,
  resizeColumnLabel: (column) => `Resize column ${column}`,
};
