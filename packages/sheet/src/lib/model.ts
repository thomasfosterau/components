import { evaluate } from './evaluate.ts';
import { clipRanges, parseFormula, precedents, type Node } from './formula.ts';
import { cellsOf, formatAddress, parseAddress, type Address } from './reference.ts';
import { CellError, parseInput, type CellValue } from './value.ts';

/** One cell's entry before and after a change, as typed (`'=A1*2'`, `'12'`). */
export interface CellChange {
  readonly ref: string;
  readonly before: string;
  readonly after: string;
}

export interface SheetOptions {
  /** @defaultValue `100` */
  readonly rows?: number;
  /** @defaultValue `26` */
  readonly columns?: number;
  /** Entries by reference: `{ A1: 'Seed', B2: 12, C2: '=B2*3' }`. */
  readonly cells?: Readonly<Record<string, string | number | boolean>>;
}

type Listener = (changes: readonly CellChange[]) => void;

const key = ({ row, column }: Address): string => `${row},${column}`;

const addressOf = (cell: string): Address => {
  const [row = 0, column = 0] = cell.split(',').map(Number);
  return { row, column };
};

/**
 * A sheet's cells, formulas and history, independent of any view. Setting a
 * cell recalculates the formulas that depend on it, in dependency order; a
 * formula in a cycle shows `#CIRC!`.
 */
export class SheetModel {
  readonly rows: number;
  readonly columns: number;
  readonly #inputs = new Map<string, string>();
  readonly #formulas = new Map<string, Node>();
  readonly #values = new Map<string, CellValue>();
  /** Which formulas read each cell. */
  readonly #dependents = new Map<string, Set<string>>();
  /** Which cells each formula reads. */
  readonly #reads = new Map<string, readonly string[]>();
  readonly #undo: (readonly CellChange[])[] = [];
  readonly #redo: (readonly CellChange[])[] = [];
  readonly #listeners = new Set<Listener>();

  constructor({ rows = 100, columns = 26, cells = {} }: SheetOptions = {}) {
    this.rows = rows;
    this.columns = columns;
    const changed: string[] = [];
    for (const [ref, entry] of Object.entries(cells)) {
      const address = this.#address(ref);
      if (address) {
        this.#write(
          address,
          typeof entry === 'boolean' ? (entry ? 'TRUE' : 'FALSE') : String(entry),
        );
        changed.push(key(address));
      }
    }
    this.#recalculate(changed);
  }

  /** The computed value at `ref` (`'B2'` or an address); off the sheet is `#REF!`. */
  get(ref: string | Address): CellValue {
    const address = typeof ref === 'string' ? this.#address(ref) : ref;
    return address && this.#contains(address)
      ? (this.#values.get(key(address)) ?? null)
      : new CellError('#REF!');
  }

  /** The entry at `ref` as typed, `''` when empty. */
  input(ref: string | Address): string {
    const address = typeof ref === 'string' ? this.#address(ref) : ref;
    return address ? (this.#inputs.get(key(address)) ?? '') : '';
  }

  /** The formula at `ref`, with its `=`, or `undefined`. */
  formula(ref: string | Address): string | undefined {
    const input = this.input(ref);
    return input.startsWith('=') && input.length > 1 ? input : undefined;
  }

  /** Sets one cell; see `setMany`. */
  set(ref: string | Address, input: string | number | boolean): readonly CellChange[] {
    return this.setMany([[ref, input]]);
  }

  /** Sets several cells as one change, undone in one step. Returns what changed. */
  setMany(
    entries: Iterable<readonly [string | Address, string | number | boolean]>,
  ): readonly CellChange[] {
    const changes: CellChange[] = [];
    for (const [ref, entry] of entries) {
      const address = typeof ref === 'string' ? this.#address(ref) : ref;
      if (!address || !this.#contains(address)) {
        continue;
      }
      const after = typeof entry === 'boolean' ? (entry ? 'TRUE' : 'FALSE') : String(entry);
      const before = this.input(address);
      if (before !== after) {
        changes.push({ ref: formatAddress(address), before, after });
      }
    }
    if (changes.length > 0) {
      this.#apply(changes, 'after');
      this.#undo.push(changes);
      this.#redo.length = 0;
    }
    return changes;
  }

  get canUndo(): boolean {
    return this.#undo.length > 0;
  }

  get canRedo(): boolean {
    return this.#redo.length > 0;
  }

  undo(): readonly CellChange[] {
    const changes = this.#undo.pop();
    if (!changes) {
      return [];
    }
    this.#apply(changes, 'before');
    this.#redo.push(changes);
    return changes;
  }

  redo(): readonly CellChange[] {
    const changes = this.#redo.pop();
    if (!changes) {
      return [];
    }
    this.#apply(changes, 'after');
    this.#undo.push(changes);
    return changes;
  }

  /** Calls `listener` after every change, undo and redo; returns a function that stops it. */
  subscribe(listener: Listener): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Whether `address` holds an entry. */
  filled(address: Address): boolean {
    return this.#inputs.has(key(address));
  }

  /** Where every entry is, in no particular order. */
  addresses(): readonly Address[] {
    return Array.from(this.#inputs.keys(), addressOf);
  }

  /** The last row and column that hold an entry, or `undefined` for an empty sheet. */
  extent(): Address | undefined {
    let last: Address | undefined;
    for (const { row, column } of this.addresses()) {
      last = { row: Math.max(last?.row ?? 0, row), column: Math.max(last?.column ?? 0, column) };
    }
    return last;
  }

  #address(ref: string): Address | undefined {
    return parseAddress(ref);
  }

  #contains({ row, column }: Address): boolean {
    return row >= 0 && column >= 0 && row < this.rows && column < this.columns;
  }

  #apply(changes: readonly CellChange[], side: 'before' | 'after'): void {
    const touched: string[] = [];
    for (const change of changes) {
      const address = this.#address(change.ref);
      if (address) {
        this.#write(address, change[side]);
        touched.push(key(address));
      }
    }
    this.#recalculate(touched);
    const reported =
      side === 'after'
        ? changes
        : changes.map(({ ref, before, after }) => ({ ref, before: after, after: before }));
    for (const listener of this.#listeners) {
      listener(reported);
    }
  }

  #write(address: Address, input: string): void {
    const cell = key(address);
    for (const read of this.#reads.get(cell) ?? []) {
      this.#dependents.get(read)?.delete(cell);
    }
    this.#reads.delete(cell);
    this.#formulas.delete(cell);
    if (input === '') {
      this.#inputs.delete(cell);
      this.#values.delete(cell);
      return;
    }
    this.#inputs.set(cell, input);
    const parsed = parseInput(input);
    if ('value' in parsed) {
      this.#values.set(cell, parsed.value);
      return;
    }
    const node = clipRanges(parseFormula(parsed.formula), this);
    this.#formulas.set(cell, node);
    const reads = [
      ...new Set(
        precedents(node)
          .flatMap((target) => ('start' in target ? Array.from(cellsOf(target)) : [target]))
          .map(key),
      ),
    ];
    this.#reads.set(cell, reads);
    for (const read of reads) {
      let dependents = this.#dependents.get(read);
      if (!dependents) {
        dependents = new Set();
        this.#dependents.set(read, dependents);
      }
      dependents.add(cell);
    }
  }

  /** `changed` and every cell downstream of it. */
  #downstream(changed: readonly string[]): Set<string> {
    const affected = new Set<string>();
    const queue = [...changed];
    for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
      if (!affected.has(cell)) {
        affected.add(cell);
        queue.push(...(this.#dependents.get(cell) ?? []));
      }
    }
    return affected;
  }

  /** Counts down `dependent`'s unfinished precedents, queueing it in `ready` once none are left. */
  static #release(waiting: Map<string, number>, ready: string[], dependent: string): void {
    const count = waiting.get(dependent);
    if (count === undefined) {
      return;
    }
    waiting.set(dependent, count - 1);
    if (count === 1) {
      ready.push(dependent);
    }
  }

  /** Recomputes the formulas among `changed` and everything downstream of them, in dependency order. */
  #recalculate(changed: readonly string[]): void {
    const affected = this.#downstream(changed);
    const formulas = [...affected].filter((cell) => this.#formulas.has(cell));
    const waiting = new Map(
      formulas.map((cell) => [
        cell,
        (this.#reads.get(cell) ?? []).filter(
          (read) => this.#formulas.has(read) && affected.has(read),
        ).length,
      ]),
    );
    const ready = formulas.filter((cell) => waiting.get(cell) === 0);
    const lookup = (address: Address): CellValue => this.get(address);
    for (let cell = ready.pop(); cell !== undefined; cell = ready.pop()) {
      waiting.delete(cell);
      const node = this.#formulas.get(cell);
      if (node) {
        this.#values.set(cell, evaluate(node, lookup));
      }
      for (const dependent of this.#dependents.get(cell) ?? []) {
        SheetModel.#release(waiting, ready, dependent);
      }
    }
    // What is left waits on itself: a cycle, or a formula downstream of one.
    for (const cell of waiting.keys()) {
      this.#values.set(cell, new CellError('#CIRC!'));
    }
  }
}

/** A sheet of `rows` by `columns`, with any starting entries. */
export const createSheet = (options?: SheetOptions): SheetModel => new SheetModel(options);
