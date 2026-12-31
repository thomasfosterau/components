/**
 * What the user chose for each target field in the field map, and the
 * mapping of the spec each choice makes.
 *
 * It reaches the headless core by the package's own name, as `session.ts` does.
 *
 * @module
 */

import {
  columnRef,
  resolveColumn,
  type ColumnRef,
  type ColumnSuggestion,
  type FieldDescriptor,
  type FieldMapping,
  type ImportTarget,
  type ParseOptions,
  type SourceCell,
  type SourceTable,
  type TargetSchema,
} from '@thomasfosterau/components-import';
import * as Array from 'effect/Array';
import * as Match from 'effect/Match';
import * as MutableHashSet from 'effect/MutableHashSet';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import type * as Schema from 'effect/Schema';
import * as String from 'effect/String';

/**
 * How a column's numbers are written: `'plain'` is `1234.56`, `'comma'` is
 * `1,234.56`, `'point'` is `1.234,56` and `'space'` is `1 234,56`.
 */
export type NumberStyle = 'plain' | 'comma' | 'point' | 'space';

/** How the user said a column's text is written, each as they entered it. */
export interface ParseChoice {
  /** The texts that mean an empty cell, separated by commas. */
  readonly empty?: string | undefined;
  /** For a number field. */
  readonly numbers?: NumberStyle | undefined;
  /** For a number field: whether `12%` is 0.12. */
  readonly percent?: boolean | undefined;
  /** For a date field: a pattern, such as `D/M/YYYY`. */
  readonly date?: string | undefined;
  /** For a boolean field: the word for true. */
  readonly yes?: string | undefined;
  /** For a boolean field: the word for false. */
  readonly no?: string | undefined;
}

/** How the user filled a field other than with one column as it stands. */
export type FieldTransform =
  /** The same value on every row, as text. */
  | { readonly kind: 'constant'; readonly value: string }
  /**
   * Columns joined: `{First name} {Last name}` names them by their headers,
   * and `{2}` is the second column.
   */
  | { readonly kind: 'template'; readonly template: string }
  /** One part of the choice's column, by position from 0. */
  | { readonly kind: 'split'; readonly separator: string; readonly index: number }
  /** What a regular expression finds in the choice's column: one of its groups, or 0 for the whole match. */
  | { readonly kind: 'regex'; readonly pattern: string; readonly group: number }
  /** The choice's column looked up in a map; a value mapped to `''` counts as unmapped. */
  | {
      readonly kind: 'valueMap';
      readonly map: Readonly<Record<string, string>>;
      readonly otherwise: 'error' | 'undefined' | 'keep';
    }
  /** One of the app's own transforms, over these columns. */
  | {
      readonly kind: 'custom';
      readonly name: string;
      readonly columns: ReadonlyArray<number | undefined>;
      readonly args?: Schema.Json | undefined;
    }
  /**
   * A saved mapping the field map has no controls for, such as one with
   * several date patterns, kept as it is.
   */
  | { readonly kind: 'saved'; readonly mapping: FieldMapping };

/** What the user chose for one target field: a column by position, another way to fill it, or neither. */
export interface FieldChoice {
  /** The column's position, or `undefined` for no column. */
  readonly column: number | undefined;
  /** Whether the choice is the mapper's suggestion, not yet confirmed by the user. */
  readonly suggested: boolean;
  /** How the column's text is written, when it is taken as it stands. */
  readonly parse?: ParseChoice | undefined;
  /** How the field is filled, when it is not the column as it stands. */
  readonly transform?: FieldTransform | undefined;
}

/** The field map's choices, keyed by target field. */
export type FieldChoices = Readonly<Record<string, FieldChoice>>;

/** One of the app's own transforms, as the field map offers it. */
export interface TransformChoice {
  /** The name it is registered under with `makeTransforms`. */
  readonly name: string;
  /** What the user reads. */
  readonly label: string;
  /** A label for each column it takes, in the order its `run` takes their values. */
  readonly columnLabels: ReadonlyArray<string>;
  /** Its arguments, when it takes any. */
  readonly args?: Schema.Json | undefined;
  /** The keys of the target fields it is offered for; every field when omitted. */
  readonly fields?: ReadonlyArray<string> | undefined;
}

/** The choices the suggestions give, keeping every choice the user has confirmed. */
export const seedChoices = <S extends TargetSchema>(
  target: ImportTarget<S>,
  suggestions: ReadonlyArray<ColumnSuggestion>,
  previous: FieldChoices,
): FieldChoices =>
  Record.fromEntries(
    Array.map(target.descriptor.fields, (field) => {
      const kept = Option.fromUndefinedOr(previous[field.key]).pipe(
        Option.filter((choice) => !choice.suggested),
      );
      const choice = Option.getOrElse(kept, (): FieldChoice => {
        const suggestion = Array.findFirst(
          suggestions,
          (columnSuggestion) => columnSuggestion.field === field.key,
        );
        return Option.match(suggestion, {
          onNone: () => ({ column: undefined, suggested: false }),
          onSome: (columnSuggestion) => ({
            column: columnSuggestion.column.index,
            suggested: true,
          }),
        });
      });
      return [field.key, choice] as const;
    }),
  );

/** A cell as the UI shows it: its text, a `Date` as ISO 8601, nothing for an empty or invalid one. */
export const cellDisplay = (cell: SourceCell): string => {
  if (Predicate.isDate(cell)) return Number.isNaN(cell.getTime()) ? '' : cell.toISOString();
  return cell === undefined ? '' : globalThis.String(cell);
};

/** How many columns the table has: its header's width, or its widest row. */
export const columnCount = (table: SourceTable): number =>
  Array.reduce(table.rows, table.headers.length, (widest, row) =>
    Math.max(widest, row.cells.length),
  );

/** A text without its case and outer spaces, for a loose comparison. */
const fold = (text: string): string => String.toLowerCase(String.trim(text));

const PLACEHOLDER = /\{([^{}]+)\}/gu;

/** The column a template's `{name}` is: by header, else by position from 1. */
export const namedColumn = (table: SourceTable, name: string): Option.Option<number> => {
  const wanted = fold(name);
  const position = /^\d+$/u.test(wanted) ? Number(wanted) - 1 : -1;
  return Array.findFirstIndex(table.headers, (header) => header === name).pipe(
    Option.orElse(() => Array.findFirstIndex(table.headers, (h) => fold(h) === wanted)),
    Option.orElse(() =>
      position >= 0 && position < columnCount(table) ? Option.some(position) : Option.none(),
    ),
  );
};

/** The `{name}`s of a template, each with the column it is, if any. */
const placeholders = (table: SourceTable, template: string) =>
  Array.map(Array.fromIterable(template.matchAll(PLACEHOLDER)), ([, name = '']) => ({
    name,
    column: namedColumn(table, name),
  }));

/** The first name in a template that is no column of the table. */
export const unknownColumn = (table: SourceTable, template: string): string | undefined =>
  Array.findFirst(placeholders(table, template), ({ column }) => Option.isNone(column)).pipe(
    Option.map(({ name }) => name),
    Option.getOrUndefined,
  );

const templateMapping = (table: SourceTable, template: string): FieldMapping => {
  const columns = Array.dedupe(
    Array.getSomes(Array.map(placeholders(table, template), ({ column }) => column)),
  );
  // An unknown name becomes a position past the columns, which the engine refuses.
  const position = (name: string): number =>
    namedColumn(table, name).pipe(
      Option.flatMap((column) => Array.findFirstIndex(columns, (index) => index === column)),
      Option.getOrElse(() => columns.length),
    );
  return {
    kind: 'template',
    template: template.replace(PLACEHOLDER, (_, name: string) => `{${position(name)}}`),
    columns: Array.map(columns, (index) => columnRef(table, index)),
  };
};

export const numberParse: Record<NumberStyle, ParseOptions> = {
  plain: {},
  comma: { decimalChar: '.', groupChar: ',' },
  point: { decimalChar: ',', groupChar: '.' },
  space: { decimalChar: ',', groupChar: ' ' },
};

const filled = (text: string | undefined): Option.Option<string> =>
  Option.fromUndefinedOr(text).pipe(Option.map(String.trim), Option.filter(String.isNonEmpty));

/** The spec's parse options for how the user said a column is written; always trimmed. */
const parseOptionsOf = (choice: ParseChoice): ParseOptions => {
  const nullValues = Option.map(filled(choice.empty), (texts) =>
    Array.dedupe(['', ...Array.map(String.split(texts, ','), String.trim)]),
  );
  const percent = Option.filter(Option.fromUndefinedOr(choice.percent), (on) => on);
  const booleans = Option.all([filled(choice.yes), filled(choice.no)]);
  const datePatterns = Option.map(filled(choice.date), (pattern) => [pattern]);
  const given: ReadonlyArray<Option.Option<ParseOptions>> = [
    Option.some({ trimWhitespace: true }),
    Option.some(numberParse[choice.numbers ?? 'plain']),
    Option.map(nullValues, (value) => ({ nullValues: value })),
    Option.map(percent, (value) => ({ percent: value })),
    Option.map(booleans, (value) => ({ booleans: value })),
    Option.map(datePatterns, (value) => ({ datePatterns: value })),
  ];
  return Array.reduce(Array.getSomes(given), {}, (all: ParseOptions, one) => ({ ...all, ...one }));
};

/** A transform over the choice's one column. */
type ColumnTransform = Extract<FieldTransform, { kind: 'split' | 'regex' | 'valueMap' }>;

const columnMapping = (
  table: SourceTable,
  index: number,
  transform: ColumnTransform,
): FieldMapping => {
  const column = columnRef(table, index);
  return transform.kind === 'valueMap'
    ? { ...transform, column, map: Record.filter(transform.map, String.isNonEmpty) }
    : { ...transform, column };
};

const customMapping = (
  table: SourceTable,
  { name, columns, args }: Extract<FieldTransform, { kind: 'custom' }>,
): FieldMapping => {
  const mapping = {
    kind: 'custom' as const,
    name,
    columns: Array.map(Array.filter(columns, Predicate.isNotUndefined), (index) =>
      columnRef(table, index),
    ),
  };
  return args === undefined ? mapping : { ...mapping, args };
};

/** The mapping of a choice that takes its column as it stands, or no column. */
const wholeMapping = (table: SourceTable, { column, parse }: FieldChoice): FieldMapping =>
  column === undefined
    ? { kind: 'skip' }
    : {
        kind: 'column',
        column: columnRef(table, column),
        parse: parseOptionsOf(parse ?? {}),
      };

/** The spec's mapping for one field's choice. */
export const mappingOf = (table: SourceTable, choice: FieldChoice): FieldMapping => {
  const { column, transform } = choice;
  if (transform === undefined) return wholeMapping(table, choice);
  const overColumn = (one: ColumnTransform): FieldMapping =>
    column === undefined ? { kind: 'skip' } : columnMapping(table, column, one);
  return Match.value(transform).pipe(
    Match.discriminatorsExhaustive('kind')({
      constant: (constant): FieldMapping => constant,
      template: ({ template }) => templateMapping(table, template),
      custom: (custom) => customMapping(table, custom),
      saved: ({ mapping }) => mapping,
      split: overColumn,
      regex: overColumn,
      valueMap: overColumn,
    }),
  );
};

/** The columns a mapping names. */
export const refsOf = (mapping: FieldMapping): ReadonlyArray<ColumnRef> => {
  if (Predicate.hasProperty(mapping, 'columns')) return mapping.columns;
  return Predicate.hasProperty(mapping, 'column') ? [mapping.column] : [];
};

/** The positions of the columns a choice reads. */
const columnsRead = (table: SourceTable, choice: FieldChoice): ReadonlyArray<number> => {
  const { column, transform } = choice;
  if (transform?.kind === 'constant') return [];
  if (transform?.kind === 'custom')
    return Array.filter(transform.columns, Predicate.isNotUndefined);
  if (transform?.kind === 'template') {
    return Array.getSomes(
      Array.map(placeholders(table, transform.template), (placeholder) => placeholder.column),
    );
  }
  if (transform?.kind === 'saved') {
    return Array.getSomes(
      Array.map(refsOf(transform.mapping), (ref) => resolveColumn(table.headers, ref)),
    );
  }
  return Option.toArray(Option.fromUndefinedOr(column));
};

/** The positions of the table's columns that no field reads, in order. */
export const unusedColumns = (table: SourceTable, choices: FieldChoices): ReadonlyArray<number> => {
  const used = Array.flatMap(Record.values(choices), (choice) => columnsRead(table, choice));
  return Array.filter(
    globalThis.Array.from({ length: columnCount(table) }, (_, index) => index),
    (index) => !Array.contains(used, index),
  );
};

/**
 * What the user has still to say about a field: `'missing'` for a required
 * field nothing fills, `'incomplete'` for a setting left empty, or nothing.
 */
export type ChoiceGap = 'missing' | 'incomplete' | undefined;

const hasEmptySetting = (transform: FieldTransform): boolean =>
  Match.value(transform).pipe(
    Match.discriminatorsExhaustive('kind')({
      constant: ({ value }) => String.isEmpty(String.trim(value)),
      template: ({ template }) => String.isEmpty(String.trim(template)),
      split: ({ separator }) => String.isEmpty(separator),
      regex: ({ pattern }) => String.isEmpty(pattern),
      custom: ({ columns }) => Array.some(columns, Predicate.isUndefined),
      valueMap: () => false,
      saved: () => false,
    }),
  );

/** What a field's choice still lacks. */
export const choiceGap = (field: FieldDescriptor, choice: FieldChoice | undefined): ChoiceGap => {
  if (choice?.transform !== undefined) {
    return hasEmptySetting(choice.transform) ? 'incomplete' : undefined;
  }
  if (choice?.column === undefined) return field.isRequired ? 'missing' : undefined;
  const { yes, no } = choice.parse ?? {};
  return Option.isSome(filled(yes)) === Option.isSome(filled(no)) ? undefined : 'incomplete';
};

/** A column's different values, for the user to say what each becomes. */
export interface ColumnValues {
  readonly values: ReadonlyArray<string>;
  /** How many more there are than `values` holds. */
  readonly more: number;
}

/** The first `limit` different values of a column, in table order, empty cells aside. */
export const columnValues = (table: SourceTable, column: number, limit: number): ColumnValues => {
  const seen = MutableHashSet.empty<string>();
  const values = Array.filter(
    Array.map(table.rows, (row) => cellDisplay(row.cells[column])),
    (text) => {
      if (String.isEmpty(String.trim(text)) || MutableHashSet.has(seen, text)) return false;
      MutableHashSet.add(seen, text);
      return true;
    },
  );
  return { values: Array.take(values, limit), more: Math.max(0, values.length - limit) };
};

/** A value map to start with: each value that is one of the field's literals but for its case. */
export const seedValueMap = (
  field: FieldDescriptor,
  values: ReadonlyArray<string>,
): Readonly<Record<string, string>> => {
  const members = Array.map(field.enum ?? [], globalThis.String);
  return Record.fromEntries(
    Array.getSomes(
      Array.map(values, (value) =>
        Array.findFirst(members, (member) => fold(member) === fold(value)).pipe(
          Option.map((member) => [value, member] as const),
        ),
      ),
    ),
  );
};
