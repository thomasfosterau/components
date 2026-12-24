import { formatDelimited, parseDelimited } from './csv.ts';
import { displayValue, type Formatters } from './display.ts';
import { shiftFormula } from './formula.ts';
import type { GridAction } from './keys.ts';
import type { CellChange, SheetModel } from './model.ts';
import {
  cellsOf,
  formatAddress,
  inRange,
  rangeOf,
  rangeSize,
  type Address,
  type CellRange,
} from './reference.ts';

/** `enter`: typing replaced the cell, so arrows commit and move. `edit`: F2 or a double-click, so arrows move the caret. */
export type EditMode = 'enter' | 'edit';

export interface ViewOptions {
  readonly sheet: () => SheetModel;
  readonly readonly: () => boolean;
  readonly onChange: (changes: readonly CellChange[]) => void;
  readonly announce: (text: string) => void;
  readonly formatters: () => Formatters;
  readonly editedLabel: (ref: string, value: string) => string;
  readonly selectionLabel: (start: string, end: string, cells: number) => string;
}

/** A sheet's selection and editing state, apart from its rendering. */
export class SheetView {
  active = $state<Address>({ row: 0, column: 0 });
  anchor = $state<Address>({ row: 0, column: 0 });
  editing = $state<EditMode | undefined>();
  draft = $state('');
  /** Bumped by every change to the sheet, so reads of it re-run. */
  version = $state(0);
  readonly #options: ViewOptions;

  constructor(options: ViewOptions) {
    this.#options = options;
  }

  get selection(): CellRange {
    return rangeOf(this.anchor, this.active);
  }

  isSelected(address: Address): boolean {
    return inRange(this.selection, address);
  }

  /** Moves the active cell; `extend` keeps the anchor, so the selection grows. */
  moveTo(to: Address, extend = false): void {
    this.active = to;
    if (!extend) {
      this.anchor = to;
    }
    const { rows, columns } = rangeSize(this.selection);
    if (extend && rows * columns > 1) {
      const { start, end } = this.selection;
      this.#options.announce(
        this.#options.selectionLabel(formatAddress(start), formatAddress(end), rows * columns),
      );
    }
  }

  select(range: CellRange): void {
    this.anchor = range.start;
    this.active = range.end;
  }

  selectAll(): void {
    const sheet = this.#options.sheet();
    this.anchor = { row: 0, column: 0 };
    this.moveTo({ row: sheet.rows - 1, column: sheet.columns - 1 }, true);
  }

  /** Starts editing the active cell, with `text` in place of its entry when given. */
  startEdit(mode: EditMode, text?: string): boolean {
    if (this.#options.readonly()) {
      return false;
    }
    this.draft = text ?? this.#options.sheet().input(this.active);
    this.editing = mode;
    return true;
  }

  cancel(): void {
    this.editing = undefined;
    this.draft = '';
  }

  /** Writes the draft to the active cell, then moves by `step` (down for Enter, right for Tab). */
  commit(step: Address = { row: 0, column: 0 }): void {
    if (this.editing === undefined) {
      return;
    }
    const address = this.active;
    const changes = this.#options.sheet().set(address, this.draft);
    this.editing = undefined;
    this.draft = '';
    this.#report(changes);
    if (changes.length > 0) {
      this.#options.announce(
        this.#options.editedLabel(formatAddress(address), this.displayed(address)),
      );
    }
    const sheet = this.#options.sheet();
    this.moveTo({
      row: Math.min(sheet.rows - 1, Math.max(0, address.row + step.row)),
      column: Math.min(sheet.columns - 1, Math.max(0, address.column + step.column)),
    });
  }

  displayed(address: Address): string {
    return displayValue(this.#options.sheet().get(address), this.#options.formatters());
  }

  clear(): void {
    if (this.#options.readonly()) {
      return;
    }
    this.#report(
      this.#options
        .sheet()
        .setMany([...cellsOf(this.selection)].map((address) => [address, ''] as const)),
    );
  }

  /**
   * Ctrl+D (down) or Ctrl+R (right): copies the selection's first row or
   * column across the rest, moving relative references; a single cell copies
   * the one above or to its left.
   */
  fill(direction: 'down' | 'right'): void {
    if (this.#options.readonly()) {
      return;
    }
    const range = fillRange(this.selection, direction === 'down');
    if (range) {
      const sheet = this.#options.sheet();
      this.#report(sheet.setMany(fillEntries(sheet, range, direction === 'down')));
    }
  }

  undo(): void {
    if (!this.#options.readonly()) {
      this.#report(this.#options.sheet().undo());
    }
  }

  redo(): void {
    if (!this.#options.readonly()) {
      this.#report(this.#options.sheet().redo());
    }
  }

  /** The selection's shown values as tab-separated rows, for the clipboard. */
  copyText(): string {
    const { start, end } = this.selection;
    const rows: string[][] = [];
    for (let row = start.row; row <= end.row; row++) {
      const fields: string[] = [];
      for (let column = start.column; column <= end.column; column++) {
        fields.push(this.displayed({ row, column }));
      }
      rows.push(fields);
    }
    return formatDelimited(rows, '\t');
  }

  /** Writes tab-separated rows from the active cell's corner, and selects what they filled. */
  paste(text: string): void {
    if (this.#options.readonly()) {
      return;
    }
    const sheet = this.#options.sheet();
    const rows = parseDelimited(text.replace(/\r?\n$/, ''), '\t');
    const origin = this.selection.start;
    const entries: [Address, string][] = [];
    for (const [r, fields] of rows.entries()) {
      for (const [c, field] of fields.entries()) {
        const address = { row: origin.row + r, column: origin.column + c };
        if (address.row < sheet.rows && address.column < sheet.columns) {
          entries.push([address, field]);
        }
      }
    }
    if (entries.length === 0) {
      return;
    }
    this.#report(sheet.setMany(entries));
    const last = entries.at(-1)?.[0] ?? origin;
    const width = Math.max(...rows.map((fields) => fields.length));
    this.select(
      rangeOf(origin, {
        row: Math.min(last.row, sheet.rows - 1),
        column: Math.min(origin.column + width - 1, sheet.columns - 1),
      }),
    );
  }

  /** Carries out a key's action: `edit` when an editor should open, `moved` when the active cell should scroll into view. */
  perform(action: GridAction): 'edit' | 'moved' | 'done' {
    switch (action.kind) {
      case 'move':
        this.moveTo(action.to, action.extend);
        return 'moved';
      case 'edit':
        return this.startEdit('edit') ? 'edit' : 'done';
      case 'type':
        return this.startEdit('enter', action.text) ? 'edit' : 'done';
      case 'clear':
        this.clear();
        return 'done';
      case 'select-all':
        this.selectAll();
        return 'done';
      case 'fill-down':
        this.fill('down');
        return 'done';
      case 'fill-right':
        this.fill('right');
        return 'done';
      case 'undo':
        this.undo();
        return 'done';
      case 'redo':
        this.redo();
        return 'done';
      case 'resize':
        return 'done';
    }
  }

  #report(changes: readonly CellChange[]): void {
    if (changes.length > 0) {
      this.#options.onChange(changes);
    }
  }
}

/** The range a fill covers: the selection, or a single cell with the one above or to its left. */
function fillRange(selection: CellRange, down: boolean): CellRange | undefined {
  const { start, end } = selection;
  if (start.row !== end.row || start.column !== end.column) {
    return selection;
  }
  const from = down
    ? { row: start.row - 1, column: start.column }
    : { row: start.row, column: start.column - 1 };
  return from.row < 0 || from.column < 0 ? undefined : { start: from, end };
}

/** Each cell past the range's first row (or column), given the entry above (or left of) it, references moved. */
function fillEntries(sheet: SheetModel, range: CellRange, down: boolean): [Address, string][] {
  const { start } = range;
  const entries: [Address, string][] = [];
  for (const address of cellsOf(range)) {
    const offset = down ? address.row - start.row : address.column - start.column;
    if (offset !== 0) {
      const input = sheet.input(
        down
          ? { row: start.row, column: address.column }
          : { row: address.row, column: start.column },
      );
      entries.push([address, shiftInput(input, down ? offset : 0, down ? 0 : offset)]);
    }
  }
  return entries;
}

const shiftInput = (input: string, rows: number, columns: number): string =>
  input.startsWith('=') ? `=${shiftFormula(input.slice(1), rows, columns)}` : input;
