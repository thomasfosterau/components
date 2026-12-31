/**
 * How each target field is filled on a row: its mapping, checked against the
 * table and resolved to the columns it reads and a function over their cells.
 *
 * @module
 */

import * as Array from 'effect/Array';
import * as Effect from 'effect/Effect';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import * as String from 'effect/String';
import { parseTextFor, type ParseText } from './parse.ts';
import {
  type ColumnMapping,
  ColumnRef,
  type CustomMapping,
  FieldMapping,
  type ParseOptions,
  type RegexMapping,
  type SplitMapping,
  type TemplateMapping,
  type ValueMapMapping,
} from './spec.ts';
import { normaliseHeader, type SourceCell } from './table.ts';
import type { FieldDescriptor } from './target.ts';
import type { Transforms } from './transforms.ts';

/** A mapping names a column the table does not have. */
export class ColumnNotFound extends Schema.TaggedError<
  ColumnNotFound,
  { readonly brand: unique symbol }
>()('ColumnNotFound', {
  field: Schema.String,
  column: ColumnRef,
  message: Schema.String,
}) {}

/** A mapping that can't be applied to any row, such as one with a malformed pattern. */
export class InvalidMapping extends Schema.TaggedError<
  InvalidMapping,
  { readonly brand: unique symbol }
>()('InvalidMapping', {
  field: Schema.String,
  kind: Schema.String,
  message: Schema.String,
}) {}

/** A `custom` mapping names a transform the app did not register. */
export class UnknownTransform extends Schema.TaggedError<
  UnknownTransform,
  { readonly brand: unique symbol }
>()('UnknownTransform', {
  field: Schema.String,
  transform: Schema.String,
  message: Schema.String,
}) {}

/** Why one field's mapping cannot be applied. */
export type FieldPlanError = ColumnNotFound | InvalidMapping | UnknownTransform;

/** The value a field takes, as the StringTree codec reads it; none for no value. */
type FieldInput = Option.Option<Schema.Json>;

/** How one field is filled on every row. */
export interface FieldPlan {
  readonly key: string;
  /** The columns it reads, by position, in the order `read` takes their cells. */
  readonly columns: ReadonlyArray<number>;
  /** The field's value from those cells, or the message of the issue with them. */
  readonly read: (cells: ReadonlyArray<SourceCell>) => Effect.Effect<FieldInput, string>;
}

/** A plan's `read` before its columns are known, or what is wrong with the mapping. */
type Reader = Result.Result<FieldPlan['read'], string>;

/** The position `ref` names in a table with these headers, if any (see {@link ColumnRef}). */
export const resolveColumn = (
  headers: ReadonlyArray<string>,
  ref: ColumnRef,
): Option.Option<number> => {
  const fallback = Option.fromUndefinedOr(ref.index).pipe(
    Option.filter((index) => Array.isReadonlyArrayEmpty(headers) || index < headers.length),
  );
  if (!Predicate.hasProperty(ref, 'header')) return fallback;
  const wanted = normaliseHeader(ref.header);
  return Option.fromUndefinedOr(ref.index).pipe(
    Option.filter((index) => headers[index] === ref.header),
    Option.orElse(() => Array.findFirstIndex(headers, (h) => h === ref.header)),
    Option.orElse(() => Array.findFirstIndex(headers, (h) => normaliseHeader(h) === wanted)),
    Option.orElse(() => fallback),
  );
};

const describeColumn = (ref: ColumnRef): string =>
  Predicate.hasProperty(ref, 'header') ? `headed "${ref.header}"` : `at position ${ref.index}`;

/**
 * A cell as the StringTree codec reads it: text as written, any other value
 * in its canonical text (a `Date` as ISO 8601), none for an empty cell.
 */
const cellText = (cell: SourceCell): Option.Option<string> => {
  if (Predicate.isDate(cell)) {
    return Option.some(Number.isNaN(cell.getTime()) ? 'Invalid Date' : cell.toISOString());
  }
  return Option.fromUndefinedOr(cell).pipe(Option.map(globalThis.String));
};

/** The one cell a mapping over a single column reads, as text; none when it is empty. */
const filledText = (cells: ReadonlyArray<SourceCell>): Option.Option<string> =>
  cellText(cells[0]).pipe(Option.filter(String.isNonEmpty));

/** A JSON value as the StringTree codec reads it: a scalar's text, any other as it is. */
const jsonInput = (value: Schema.Json): FieldInput => {
  if (Predicate.isNumber(value) || Predicate.isBoolean(value))
    return Option.some(globalThis.String(value));
  return Option.fromNullishOr(value);
};

/** A text cell, trimmed and emptied as `parse` says, then parsed; a typed cell is its value already. */
const readColumn = (parse: ParseOptions, parseText: ParseText): FieldPlan['read'] => {
  const nullValues = parse.nullValues ?? [''];
  return ([cell]) => {
    if (!Predicate.isString(cell)) return Effect.succeed(cellText(cell));
    const text = parse.trimWhitespace === true ? String.trim(cell) : cell;
    if (Array.contains(nullValues, text)) return Effect.succeedNone;
    return Effect.asSome(Effect.fromResult(parseText(text)));
  };
};

const columnReader = (mapping: ColumnMapping, field: FieldDescriptor): Reader => {
  const parse = mapping.parse ?? {};
  return Result.map(parseTextFor(field.kind, parse), (parseText) => readColumn(parse, parseText));
};

const PLACEHOLDER = /\{(\d+)\}/gu;

const templateReader = ({ template, columns }: TemplateMapping): Reader => {
  const missing = Array.findFirst(
    [...template.matchAll(PLACEHOLDER)],
    ([, index]) => Number(index) >= columns.length,
  );
  if (Option.isSome(missing)) {
    return Result.fail(`its template has ${missing.value[0]} but only ${columns.length} columns`);
  }
  return Result.succeed((cells) => {
    const texts = Array.map(cells, (cell) => Option.getOrElse(cellText(cell), () => ''));
    if (Array.every(texts, String.isEmpty)) return Effect.succeedNone;
    return Effect.succeedSome(
      String.trim(template.replace(PLACEHOLDER, (_, index: string) => texts[Number(index)] ?? '')),
    );
  });
};

const splitReader = ({ separator, index }: SplitMapping): Reader =>
  separator === ''
    ? Result.fail('its separator is empty')
    : Result.succeed((cells) =>
        Effect.succeed(
          filledText(cells).pipe(
            Option.flatMap((text) => Array.get(String.split(text, separator), index)),
            Option.map(String.trim),
            Option.filter(String.isNonEmpty),
          ),
        ),
      );

const regexReader = ({ pattern, group }: RegexMapping): Reader =>
  Result.flatMap(
    Result.try({
      try: () => ({
        regExp: new RegExp(pattern, 'u'),
        // With an empty alternative the pattern always matches, so this counts its groups.
        groups: (new RegExp(`${pattern}|`, 'u').exec('')?.length ?? 1) - 1,
      }),
      catch: () => `"${pattern}" is not a regular expression`,
    }),
    ({ regExp, groups }): Reader =>
      group > groups
        ? Result.fail(`its pattern has no group ${group}`)
        : Result.succeed((cells) =>
            Effect.succeed(
              filledText(cells).pipe(
                Option.flatMap((text) => Option.fromNullOr(regExp.exec(text))),
                Option.flatMap((match) => Option.fromUndefinedOr(match[group])),
                Option.filter(String.isNonEmpty),
              ),
            ),
          ),
  );

const valueMapReader = ({ map, otherwise = 'error' }: ValueMapMapping): FieldPlan['read'] => {
  const unmapped = (text: string): Effect.Effect<FieldInput, string> => {
    if (text === '' || otherwise === 'undefined') return Effect.succeedNone;
    return otherwise === 'keep'
      ? Effect.succeedSome(text)
      : Effect.fail(`"${text}" is not one of the mapped values`);
  };
  return ([cell]) => {
    const text = Option.getOrElse(cellText(cell), () => '');
    return Option.match(Record.get(map, text), {
      onNone: () => unmapped(text),
      onSome: (value) => Effect.succeed(jsonInput(value)),
    });
  };
};

/** A field's reader for a `custom` mapping: the registered transform, with its arguments decoded. */
const customReader = (
  key: string,
  mapping: CustomMapping,
  transforms: Option.Option<Transforms>,
): Effect.Effect<FieldPlan['read'], InvalidMapping | UnknownTransform> =>
  Option.match(
    Option.flatMap(transforms, (registry) => registry.prepare(mapping)),
    {
      onNone: () =>
        Effect.fail(
          new UnknownTransform({
            field: key,
            transform: mapping.name,
            message: `The field "${key}" uses the transform "${mapping.name}", which is not registered.`,
          }),
        ),
      onSome: (prepare) =>
        prepare.pipe(
          Effect.mapBoth({
            onFailure: (error) =>
              invalid(
                key,
                'custom',
                `the arguments of "${mapping.name}" do not decode: ${error.message}`,
              ),
            onSuccess: (run) => (cells: ReadonlyArray<SourceCell>) =>
              Effect.map(run(cells), jsonInput),
          }),
        ),
    },
  );

const invalid = (field: string, kind: string, reason: string): InvalidMapping =>
  new InvalidMapping({
    field,
    kind,
    message: `The "${kind}" mapping of the field "${field}" cannot be applied: ${reason}.`,
  });

/** A field that takes no value from the source. */
export const skipField = (key: string): FieldPlan => ({
  key,
  columns: [],
  read: () => Effect.succeedNone,
});

/** How the spec fills one target field of a table with these headers. */
export const planField = (
  field: FieldDescriptor,
  mapping: FieldMapping,
  headers: ReadonlyArray<string>,
  transforms: Option.Option<Transforms>,
): Effect.Effect<FieldPlan, FieldPlanError> => {
  const { key } = field;
  const resolve = (ref: ColumnRef): Effect.Effect<number, ColumnNotFound> =>
    Effect.fromOption(resolveColumn(headers, ref)).pipe(
      Effect.mapError(
        () =>
          new ColumnNotFound({
            field: key,
            column: ref,
            message: `The field "${key}" is mapped to the column ${describeColumn(ref)}, which the table does not have.`,
          }),
      ),
    );
  const over = (
    refs: ReadonlyArray<ColumnRef>,
    reader: Effect.Effect<FieldPlan['read'], FieldPlanError>,
  ): Effect.Effect<FieldPlan, FieldPlanError> =>
    Effect.gen(function* () {
      const columns = yield* Effect.forEach(refs, resolve, { concurrency: 1 });

      return { key, columns, read: yield* reader };
    });
  const checked = (reader: Reader) =>
    Effect.fromResult(Result.mapError(reader, (reason) => invalid(key, mapping.kind, reason)));

  return FieldMapping.match(mapping, {
    column: (column) => over([column.column], checked(columnReader(column, field))),
    constant: ({ value }) =>
      over(
        [],
        Effect.succeed(() => Effect.succeed(jsonInput(value))),
      ),
    skip: () => Effect.succeed(skipField(key)),
    template: (template) => over(template.columns, checked(templateReader(template))),
    split: (split) => over([split.column], checked(splitReader(split))),
    regex: (regex) => over([regex.column], checked(regexReader(regex))),
    valueMap: (valueMap) => over([valueMap.column], Effect.succeed(valueMapReader(valueMap))),
    custom: (custom) => over(custom.columns, customReader(key, custom, transforms)),
  });
};
