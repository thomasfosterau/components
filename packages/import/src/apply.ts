/**
 * The mapping engine: a spec applied to a source table, row by row, each
 * row decoded by the target's own Schema.
 *
 * @module
 */

import * as Array from 'effect/Array';
import * as Effect from 'effect/Effect';
import * as HashMap from 'effect/HashMap';
import * as Option from 'effect/Option';
import * as Order from 'effect/Order';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import * as SchemaIssue from 'effect/SchemaIssue';
import * as Stream from 'effect/Stream';
import { type FieldPlan, type FieldPlanError, planField, skipField } from './fields.ts';
import type { ImportSpec } from './spec.ts';
import type { SourceCell, SourceRow, SourceTable } from './table.ts';
import type { ImportTarget, TargetSchema } from './target.ts';
import type { Transforms } from './transforms.ts';

/** A cell of the source table: its row (`SourceRow.index`) and column position. */
export interface CellPosition {
  readonly row: number;
  readonly column: number;
}

/**
 * A user's fix to one source cell, applied before mapping, so it survives a
 * later change to the mapping. `value: undefined` empties the cell.
 */
export interface CellEdit extends CellPosition {
  readonly value: SourceCell;
}

/** Why a row did not decode: one issue with one field. */
export interface RowIssue {
  /** The target field the issue is about; none for an issue with the record as a whole. */
  readonly field: Option.Option<string>;
  /** The source cell the field was read from; none for a constant or unmapped field, the first for a mapping over several. */
  readonly cell: Option.Option<CellPosition>;
  readonly message: string;
}

/** One source row's outcome: the decoded record, or every issue that stopped it. */
export interface MappedRow<A> {
  /** The source row's `index`. */
  readonly row: number;
  readonly result: Result.Result<A, Array.NonEmptyReadonlyArray<RowIssue>>;
}

/** Options for {@link applyMapping}. */
export interface ApplyMappingOptions {
  /** Cell fixes, applied to the source cells before mapping. A later edit of the same cell wins. */
  readonly edits?: ReadonlyArray<CellEdit>;
  /** The app's own transforms, from `makeTransforms`, which the spec's `custom` mappings name. */
  readonly transforms?: Transforms;
  /**
   * How many rows are mapped at once, for transforms that wait on something
   * such as a lookup. The rows still come out in table order. Defaults to 8
   * when the spec has a `custom` mapping, and to 1 otherwise.
   */
  readonly concurrency?: number;
}

/** The spec maps a field the target does not have. */
export class UnknownTargetField extends Schema.TaggedError<
  UnknownTargetField,
  { readonly brand: unique symbol }
>()('UnknownTargetField', {
  field: Schema.String,
  message: Schema.String,
}) {}

/** Why a spec cannot be applied to a table at all. */
export type ApplyMappingError = FieldPlanError | UnknownTargetField;

/** Every target field's plan, in the target's order; a field the spec leaves out is skipped. */
const planFields = <S extends TargetSchema>(
  target: ImportTarget<S>,
  spec: ImportSpec,
  headers: ReadonlyArray<string>,
  transforms: Option.Option<Transforms>,
): Effect.Effect<ReadonlyArray<FieldPlan>, ApplyMappingError> => {
  const { fields } = target.descriptor;
  const keys = Array.map(fields, (field) => field.key);
  const unknown = Array.findFirst(Record.keys(spec.fields), (key) => !Array.contains(keys, key));
  return Option.match(unknown, {
    onSome: (field) =>
      Effect.fail(
        new UnknownTargetField({
          field,
          message: `The spec maps the field "${field}", which the target does not have.`,
        }),
      ),
    onNone: () =>
      Effect.forEach(
        fields,
        (field) =>
          Option.match(Record.get(spec.fields, field.key), {
            onNone: () => Effect.succeed(skipField(field.key)),
            onSome: (mapping) => planField(field, mapping, headers, transforms),
          }),
        { concurrency: 1 },
      ),
  });
};

const cellKey = (row: number, column: number): string => `${row}:${column}`;

/** What one field takes from one row, after edits: its value, or the message of the issue with its cells. */
const fieldInput = (
  plan: FieldPlan,
  row: SourceRow,
  edits: HashMap.HashMap<string, SourceCell>,
): Effect.Effect<Result.Result<Option.Option<Schema.Json>, string>> =>
  Effect.result(
    plan.read(
      Array.map(plan.columns, (column) =>
        HashMap.get(edits, cellKey(row.index, column)).pipe(
          Option.getOrElse(() => row.cells[column]),
        ),
      ),
    ),
  );

const formatIssue = SchemaIssue.makeFormatterStandardSchemaV1();

/** The path segment an issue starts at: the field it is about. */
const fieldOf = (path: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>) =>
  Array.head(path).pipe(
    Option.map((segment) => (Predicate.isObject(segment) ? segment.key : segment)),
    Option.filter(Predicate.isString),
  );

/** The cell an issue with a field is about: the first its mapping reads. */
const cellOf = (plan: FieldPlan, row: number): Option.Option<CellPosition> =>
  Option.map(Array.head(plan.columns), (column) => ({ row, column }));

/** A decode failure as row issues, each tied to its field and the cell that field read. */
const rowIssues = (
  issue: SchemaIssue.Issue,
  plans: ReadonlyArray<FieldPlan>,
  row: number,
): Array.NonEmptyReadonlyArray<RowIssue> => {
  const issues = Array.map(formatIssue(issue).issues, ({ path, message }): RowIssue => {
    const field = fieldOf(path ?? []);
    const plan = Option.flatMap(field, (name) => Array.findFirst(plans, ({ key }) => key === name));
    return { field, cell: Option.flatMap(plan, (found) => cellOf(found, row)), message };
  });
  return Array.match(issues, {
    onEmpty: () => [
      {
        field: Option.none(),
        cell: Option.none(),
        message: SchemaIssue.makeFormatterDefault()(issue),
      },
    ],
    onNonEmpty: (nonEmpty) => nonEmpty,
  });
};

/** A row's fields as read: the values to decode, and an issue for each field that could not be read. */
interface RowInput {
  readonly values: Readonly<Record<string, Schema.Json>>;
  readonly unread: ReadonlyArray<RowIssue>;
}

/** Reads every field of one row. */
const readRow = (
  plans: ReadonlyArray<FieldPlan>,
  row: SourceRow,
  edits: HashMap.HashMap<string, SourceCell>,
): Effect.Effect<RowInput> =>
  Effect.map(
    Effect.forEach(
      plans,
      (plan) => Effect.map(fieldInput(plan, row, edits), (input) => ({ plan, input })),
      { concurrency: 1 },
    ),
    (read) => ({
      values: Record.fromEntries(
        Array.getSomes(
          Array.map(read, ({ plan, input }) =>
            Option.map(
              Option.flatten(Result.getSuccess(input)),
              (value) => [plan.key, value] as const,
            ),
          ),
        ),
      ),
      unread: Array.getSomes(
        Array.map(read, ({ plan, input }) =>
          Option.map(Result.getFailure(input), (message): RowIssue => ({
            field: Option.some(plan.key),
            cell: cellOf(plan, row.index),
            message,
          })),
        ),
      ),
    }),
  );

/**
 * A row's outcome when some fields could not be read: those issues, and the
 * decode's own with the other fields. An unread field is absent from what
 * was decoded, so the decode's complaints about it, and about the record as
 * a whole, say nothing. The issues stay in the target's field order.
 */
const withUnread = <A>(
  plans: ReadonlyArray<FieldPlan>,
  unread: Array.NonEmptyReadonlyArray<RowIssue>,
  decoded: MappedRow<A>['result'],
): MappedRow<A>['result'] => {
  const isRead = (field: string): boolean =>
    !Array.some(unread, (issue) => Option.contains(issue.field, field));
  const others = Result.match(decoded, {
    onSuccess: () => [],
    onFailure: (issues) => Array.filter(issues, (issue) => Option.exists(issue.field, isRead)),
  });
  const position = (issue: RowIssue): number =>
    Array.findFirstIndex(plans, ({ key }) => Option.contains(issue.field, key)).pipe(
      Option.getOrElse(() => plans.length),
    );
  return Result.fail(Array.sortWith(Array.appendAll(unread, others), position, Order.Number));
};

/**
 * Applies `spec` to `table`, decoding each row into a record of the target.
 *
 * Every target field is filled as its {@link FieldMapping} says (a field the
 * spec leaves out is skipped); an empty field is an absent key. A text cell
 * a mapping cannot read (a number in the wrong format, a value a `valueMap`
 * lacks, a transform that rejects) is an issue with the row. Values go through
 * `Schema.toCodecStringTree(target.schema)`, the target's own codec over
 * text, so a text `"42"` decodes into a number field as a typed `42` does,
 * and the target's checks run as they would on any other input.
 *
 * The rows stream in table order, one {@link MappedRow} each, so a large
 * table is never decoded all at once. The stream fails before its first row
 * when the spec cannot be applied: {@link UnknownTargetField},
 * {@link ColumnNotFound}, {@link InvalidMapping} or {@link UnknownTransform}.
 *
 * A `regex` mapping's pattern runs as it is written, and some patterns take
 * exponential time: don't apply a spec from someone you don't trust on a
 * server without a time limit.
 */
export const applyMapping = <S extends TargetSchema>(
  target: ImportTarget<S>,
  spec: ImportSpec,
  table: SourceTable,
  options?: ApplyMappingOptions,
): Stream.Stream<MappedRow<S['Type']>, ApplyMappingError, S['DecodingServices']> => {
  const decode = Schema.decodeUnknownEffect(Schema.toCodecStringTree(target.schema), {
    errors: 'all',
  });
  const edits = HashMap.fromIterable(
    Array.map(
      options?.edits ?? [],
      (edit) => [cellKey(edit.row, edit.column), edit.value] as const,
    ),
  );
  const mapRow =
    (plans: ReadonlyArray<FieldPlan>) =>
    (row: SourceRow): Effect.Effect<MappedRow<S['Type']>, never, S['DecodingServices']> =>
      Effect.gen(function* () {
        const { values, unread } = yield* readRow(plans, row, edits);
        const decoded = Result.mapError(yield* Effect.result(decode(values)), (error) =>
          rowIssues(error.issue, plans, row.index),
        );

        return {
          row: row.index,
          result: Array.isReadonlyArrayNonEmpty(unread)
            ? withUnread(plans, unread, decoded)
            : decoded,
        };
      });
  const transforms = Option.fromUndefinedOr(options?.transforms);
  const waits = Array.some(Record.values(spec.fields), ({ kind }) => kind === 'custom');
  const concurrency = options?.concurrency ?? (waits ? 8 : 1);
  return Stream.unwrap(
    Effect.map(planFields(target, spec, table.headers, transforms), (plans) =>
      Stream.fromIterable(table.rows).pipe(Stream.mapEffect(mapRow(plans), { concurrency })),
    ),
  );
};
