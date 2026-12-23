/**
 * What the review does to a mapped table: the user's fixes to its cells, the
 * rows they leave out, and the outcome of a row mapped again after a fix.
 *
 * @module
 */

import type {
  CellEdit,
  ColumnRef,
  ImportSpec,
  RowIssue,
  SourceCell,
  SourceRow,
  SourceTable,
} from '@thomasfosterau/components-import';
import * as Arr from 'effect/Array';
import * as HashMap from 'effect/HashMap';
import * as Option from 'effect/Option';
import * as Order from 'effect/Order';
import * as P from 'effect/Predicate';
import * as R from 'effect/Record';
import { cellDisplay, columnCount } from './choices.ts';
import type { MappedTable } from './session.ts';

/** One row of the review grid. */
export interface ReviewRow {
  /** The source row's index. */
  readonly index: number;
  /** Its cells as text, the user's fixes included. */
  readonly cells: ReadonlyArray<string>;
  readonly issues: ReadonlyArray<RowIssue>;
  /** Whether the user left it out. */
  readonly excluded: boolean;
}

/** `edits` with `text` in one cell; a cell put back as it was has no edit. */
export const withEdit = (
  edits: ReadonlyArray<CellEdit>,
  table: SourceTable,
  { row, column, text }: { readonly row: number; readonly column: number; readonly text: string },
): ReadonlyArray<CellEdit> => {
  const others = Arr.filter(edits, (edit) => edit.row !== row || edit.column !== column);
  const original = Option.flatMap(
    Arr.findFirst(table.rows, ({ index }) => index === row),
    ({ cells }) => Option.fromUndefinedOr(cells[column]),
  );
  if (cellDisplay(Option.getOrUndefined(original)) === text) return others;
  return Arr.append(others, { row, column, value: text === '' ? undefined : text });
};

/** `rows` with `row` in or out, in row order. */
export const withRow = (
  rows: ReadonlyArray<number>,
  row: number,
  isIn: boolean,
): ReadonlyArray<number> => {
  const others = Arr.filter(rows, (other) => other !== row);
  return isIn ? Arr.sort(Arr.append(others, row), Order.Number) : others;
};

/** `mapped` with one of its rows' outcomes replaced by `outcome`, the same row mapped again. */
export const withOutcome = <A>(
  mapped: MappedTable<A>,
  row: number,
  outcome: MappedTable<A>,
): MappedTable<A> => {
  const recorded = Arr.appendAll(
    Arr.filter(Arr.zip(mapped.recordRows, mapped.records), ([index]) => index !== row),
    Arr.zip(outcome.recordRows, outcome.records),
  );
  const sorted = Arr.sortWith(recorded, ([index]) => index, Order.Number);
  return {
    records: Arr.map(sorted, ([, record]) => record),
    recordRows: Arr.map(sorted, ([index]) => index),
    invalid: Arr.sortWith(
      Arr.appendAll(
        Arr.filter(mapped.invalid, (invalid) => invalid.row !== row),
        outcome.invalid,
      ),
      (invalid) => invalid.row,
      Order.Number,
    ),
  };
};

/** `mapped` without the rows the user left out. */
export const withoutRows = <A>(
  mapped: MappedTable<A>,
  rows: ReadonlyArray<number>,
): MappedTable<A> => {
  if (Arr.isReadonlyArrayEmpty(rows)) return mapped;
  const kept = Arr.filter(
    Arr.zip(mapped.recordRows, mapped.records),
    ([index]) => !Arr.contains(rows, index),
  );
  return {
    records: Arr.map(kept, ([, record]) => record),
    recordRows: Arr.map(kept, ([index]) => index),
    invalid: Arr.filter(mapped.invalid, ({ row }) => !Arr.contains(rows, row)),
  };
};

/** The table's rows as the grid shows them: every one, or those `isListed`. */
export const reviewRows = (
  table: SourceTable,
  mapped: MappedTable<unknown>,
  edits: ReadonlyArray<CellEdit>,
  excluded: ReadonlyArray<number>,
  isListed: (row: number) => boolean,
): ReadonlyArray<ReviewRow> => {
  const width = columnCount(table);
  const fixes = Arr.groupBy(edits, ({ row }) => String(row));
  const issues = HashMap.fromIterable(
    Arr.map(mapped.invalid, (invalid) => [invalid.row, invalid.issues] as const),
  );
  const cellsOf = ({ index, cells }: SourceRow): ReadonlyArray<string> => {
    const fixed = R.get(fixes, String(index));
    const cellAt = (column: number): SourceCell =>
      Option.flatMap(
        fixed,
        Arr.findFirst((edit) => edit.column === column),
      ).pipe(Option.match({ onNone: () => cells[column], onSome: ({ value }) => value }));
    return Array.from({ length: width }, (_, column) => cellDisplay(cellAt(column)));
  };
  return Arr.map(
    Arr.filter(table.rows, ({ index }) => isListed(index)),
    (row) => ({
      index: row.index,
      cells: cellsOf(row),
      issues: Option.getOrElse(HashMap.get(issues, row.index), () => []),
      excluded: Arr.contains(excluded, row.index),
    }),
  );
};

/** The messages of the issues with one cell of a row. */
export const cellIssues = (row: ReviewRow, column: number): ReadonlyArray<string> =>
  Arr.map(
    Arr.filter(row.issues, ({ cell }) =>
      Option.exists(cell, (position) => position.column === column),
    ),
    ({ message }) => message,
  );

/** How many of the rows have an issue with each field, in the order they first come up. */
export const issueCounts = (
  mapped: MappedTable<unknown>,
): ReadonlyArray<{ readonly field: string; readonly rows: number }> => {
  const fields = Arr.flatMap(mapped.invalid, ({ issues }) =>
    Arr.dedupe(Arr.getSomes(Arr.map(issues, ({ field }) => field))),
  );
  return Arr.map(R.toEntries(Arr.groupBy(fields, (field) => field)), ([field, rows]) => ({
    field,
    rows: rows.length,
  }));
};

const refsOf = (spec: ImportSpec): ReadonlyArray<ColumnRef> =>
  Arr.flatMap(R.values(spec.fields), (mapping) => {
    if ('columns' in mapping) return mapping.columns;
    return 'column' in mapping ? [mapping.column] : [];
  });

/** Whether the spec reads the column at `index` of `table`. */
export const isColumnRead = (spec: ImportSpec, table: SourceTable, index: number): boolean =>
  Arr.some(
    refsOf(spec),
    (ref) =>
      ref.index === index || (P.hasProperty(ref, 'header') && ref.header === table.headers[index]),
  );
