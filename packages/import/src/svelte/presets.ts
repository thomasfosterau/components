/**
 * Saved mappings: finding the one made for files like this one, and turning
 * its spec back into the choices, read and reader options the steps show.
 *
 * It reaches the headless core by the package's own name, as `session.ts` does.
 *
 * @module
 */

import {
  columnRef,
  fingerprintOf,
  isSameSource,
  resolveColumn,
  sourceTableFromRegion,
  type ColumnRef,
  type FieldDescriptor,
  FieldMapping,
  type ImportSource,
  type ImportSpec,
  type ImportTarget,
  type ParseOptions,
  type SourceRead,
  type SourceTable,
  type TargetSchema,
} from '@thomasfosterau/components-import';
import * as Array from 'effect/Array';
import * as Equal from 'effect/Equal';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import * as Schema from 'effect/Schema';
import * as String from 'effect/String';
import {
  mappingOf,
  namedColumn,
  numberParse,
  refsOf,
  type FieldChoice,
  type FieldChoices,
  type FieldTransform,
  type NumberStyle,
  type ParseChoice,
  type TransformChoice,
} from './choices.ts';
import {
  defaultReaderChoice,
  readFile,
  sameReaderChoice,
  type ImportFile,
  type ReaderChoice,
  type SeparatorChoice,
} from './session.ts';

/** A mapping saved from an earlier import, for the user to use again. */
export interface ImportPreset {
  /** What the user reads. Each preset's is different. */
  readonly name: string;
  /** The mapping: an import's `result.spec`, decoded with `decodeImportSpec` when it comes from storage. */
  readonly spec: ImportSpec;
}

/** The rows a spec skips and where its header is. */
export const readOf = ({ headerRow, skipRows }: ImportSource): SourceRead =>
  headerRow === undefined ? { skipRows } : { headerRow, skipRows };

/**
 * An `Option` as a stored spec holds it — `Some` with its value, or `None` —
 * read back from JSON or held in memory alike.
 */
const StoredOption = <S extends Schema.Constraint>(schema: S) =>
  Schema.Union([Schema.TaggedStruct('Some', { value: schema }), Schema.TaggedStruct('None', {})]);

/** The part of a spec's reader options there are controls for. */
const SavedReaderOptions = Schema.Struct({
  dialect: Schema.optionalKey(
    StoredOption(Schema.Struct({ separator: Schema.String, wrapper: Schema.String })),
  ),
  allowVariableColumns: Schema.optionalKey(StoredOption(Schema.Boolean)),
  inferTypes: Schema.optionalKey(StoredOption(Schema.Boolean)),
});

const decodeReaderOptions = Schema.decodeUnknownOption(SavedReaderOptions);

/** A stored `Some`/`None` pair as the `Option` it was. */
const toOption = <A>(
  stored: { readonly _tag: 'Some'; readonly value: A } | { readonly _tag: 'None' },
): Option.Option<A> => ('value' in stored ? Option.some(stored.value) : Option.none());

const SEPARATORS: ReadonlyArray<SeparatorChoice> = [',', ';', '\t'];

const isUnicode = (encoding: string): boolean => String.toLowerCase(encoding).startsWith('utf');

/**
 * The encoding to read `file` in as `spec` was. Detection tells Unicode from
 * the rest, so a saved encoding only settles which of the rest it is.
 */
const encodingFor = (file: ImportFile, { encoding }: ImportSource): string | undefined => {
  const settled = Option.all([
    Option.fromUndefinedOr(encoding),
    Option.fromUndefinedOr(file.encoding),
  ]).pipe(
    Option.filter(([saved, found]) => saved !== found && !isUnicode(saved) && !isUnicode(found)),
    Option.map(([saved]) => saved),
  );
  return Option.getOrElse(settled, () => file.reader?.encoding);
};

/** How to read `file` as a spec's source was read. */
export const readerFor = (file: ImportFile, source: ImportSource): ReaderChoice => {
  const saved = Option.getOrElse(
    decodeReaderOptions(source.readerOptions),
    (): typeof SavedReaderOptions.Type => ({}),
  );
  const dialect = Option.flatten(Option.map(Option.fromUndefinedOr(saved.dialect), toOption));
  const separator = Array.findFirst(
    SEPARATORS,
    (known) => known === Option.getOrUndefined(Option.map(dialect, (data) => data.separator)),
  );
  return {
    encoding: encodingFor(file, source),
    separator: Option.getOrElse(separator, () => defaultReaderChoice.separator),
    quote: Option.exists(dialect, ({ wrapper }) => wrapper === "'") ? "'" : '"',
    allowRaggedRows: Option.getOrElse(
      Option.flatten(Option.map(Option.fromUndefinedOr(saved.allowVariableColumns), toOption)),
      () => defaultReaderChoice.allowRaggedRows,
    ),
    inferTypes: Option.getOrElse(
      Option.flatten(Option.map(Option.fromUndefinedOr(saved.inferTypes), toOption)),
      () => defaultReaderChoice.inferTypes,
    ),
  };
};

/** The column a saved reference names. A header the table lacks names none: its old position may hold anything. */
const columnOf = ({ headers }: SourceTable, ref: ColumnRef): Option.Option<number> =>
  resolveColumn(headers, ref).pipe(
    Option.filter(
      () =>
        Array.isReadonlyArrayEmpty(headers) ||
        !Predicate.hasProperty(ref, 'header') ||
        Option.isSome(resolveColumn(headers, { header: ref.header })),
    ),
  );

/** `mapping` with each column named as this table has it, or none when it lacks one. */
const rebased = (table: SourceTable, mapping: FieldMapping): Option.Option<FieldMapping> => {
  const columns = Option.all(Array.map(refsOf(mapping), (ref) => columnOf(table, ref)));
  return Option.map(columns, (indexes): FieldMapping => {
    const refs = Array.map(indexes, (index) => columnRef(table, index));
    if (Predicate.hasProperty(mapping, 'columns')) return { ...mapping, columns: refs };
    const [column] = refs;
    return Predicate.hasProperty(mapping, 'column') && column !== undefined
      ? { ...mapping, column }
      : mapping;
  });
};

const NUMBER_STYLES: ReadonlyArray<NumberStyle> = ['plain', 'comma', 'point', 'space'];

/** The settings that say what `options` says, as far as there are settings for it. */
const parseChoiceOf = (options: ParseOptions): ParseChoice => {
  const { nullValues = [], booleans, decimalChar, groupChar, percent, datePatterns = [] } = options;
  const [yes, no] = booleans === undefined || booleans === false ? [] : booleans;
  const style = Array.findFirst(NUMBER_STYLES, (name) => {
    const { decimalChar: decimal, groupChar: group } = numberParse[name];
    return decimal === decimalChar && group === groupChar;
  });
  const empty = Array.filter(nullValues, String.isNonEmpty);
  return {
    empty: Array.isReadonlyArrayNonEmpty(empty) ? Array.join(empty, ', ') : undefined,
    numbers: Option.getOrUndefined(style),
    percent,
    date: datePatterns[0],
    yes,
    no,
  };
};

/** A template as the user writes one: each `{0}` as its column's header, or its position from 1. */
const templateText = (
  table: SourceTable,
  template: string,
  refs: ReadonlyArray<ColumnRef>,
): string =>
  template.replace(/\{(\d+)\}/gu, (whole, position: string) => {
    const index = Option.flatMap(Array.get(refs, Number(position)), (ref) => columnOf(table, ref));
    return Option.match(index, {
      onNone: () => whole,
      onSome: (column) => {
        const header = table.headers[column] ?? '';
        const isItsName = Option.contains(namedColumn(table, header), column);
        return `{${isItsName ? header : column + 1}}`;
      },
    });
  });

const choiceOf = (
  column: number | undefined,
  transform?: FieldTransform,
  parse?: ParseChoice,
): FieldChoice => ({ column, suggested: false, transform, parse });

/** The choice nearest to `mapping` that the field map has controls for. */
const nearestChoice = (table: SourceTable, mapping: FieldMapping): FieldChoice => {
  const indexes = Array.map(refsOf(mapping), (ref) => Option.getOrUndefined(columnOf(table, ref)));
  const [first] = indexes;
  return FieldMapping.match(mapping, {
    skip: () => choiceOf(undefined),
    column: ({ parse = {} }) => choiceOf(first, undefined, parseChoiceOf(parse)),
    constant: ({ value }) =>
      choiceOf(undefined, { kind: 'constant', value: Predicate.isString(value) ? value : '' }),
    template: ({ template, columns }) =>
      choiceOf(undefined, { kind: 'template', template: templateText(table, template, columns) }),
    split: ({ separator, index }) => choiceOf(first, { kind: 'split', separator, index }),
    regex: ({ pattern, group }) => choiceOf(first, { kind: 'regex', pattern, group }),
    valueMap: ({ map, otherwise = 'error' }) =>
      choiceOf(first, { kind: 'valueMap', map: Record.filter(map, Predicate.isString), otherwise }),
    custom: ({ name, args }) =>
      choiceOf(undefined, { kind: 'custom', name, columns: indexes, args }),
  });
};

/** Whether the field map offers a custom transform with this mapping's columns; any other mapping is offered. */
const isOffered = (
  field: FieldDescriptor,
  mapping: FieldMapping,
  transformChoices: ReadonlyArray<TransformChoice>,
): boolean =>
  mapping.kind !== 'custom' ||
  Array.some(
    transformChoices,
    ({ name, columnLabels, fields }) =>
      name === mapping.name &&
      columnLabels.length === mapping.columns.length &&
      (fields === undefined || Array.contains(fields, field.key)),
  );

/**
 * `mapping` with what it leaves unsaid as the field map says it: text is
 * trimmed, and an unmapped value is an issue.
 */
const stated = (mapping: FieldMapping): FieldMapping => {
  if (mapping.kind === 'column') {
    return { ...mapping, parse: { trimWhitespace: true, ...mapping.parse } };
  }
  return mapping.kind === 'valueMap' ? { otherwise: 'error', ...mapping } : mapping;
};

/**
 * The field map's choices for a saved spec on this table. A mapping the
 * controls can't show in full is kept as it is, and a field whose columns the
 * table lacks, or that the spec does not name, is left for the suggestions.
 */
export const choicesFrom = <S extends TargetSchema>(
  target: ImportTarget<S>,
  spec: ImportSpec,
  table: SourceTable,
  transformChoices: ReadonlyArray<TransformChoice>,
): FieldChoices =>
  Record.fromEntries(
    Array.getSomes(
      Array.map(target.descriptor.fields, (field) =>
        Record.get(spec.fields, field.key).pipe(
          Option.flatMap((mapping) => rebased(table, mapping)),
          Option.map((mapping) => {
            const nearest = nearestChoice(table, mapping);
            const isWhole =
              isOffered(field, mapping, transformChoices) &&
              Equal.equals(mappingOf(table, nearest), stated(mapping));
            const saved: FieldChoice = {
              column: undefined,
              suggested: false,
              transform: { kind: 'saved', mapping },
            };
            return [field.key, isWhole ? nearest : saved] as const;
          }),
        ),
      ),
    ),
  );

/** How many records are read to see a table's header, when a preset reads the file another way. */
const HEADER_ROWS = 100;

/**
 * The first of `presets` made for a file like `file`: the same format and
 * header names once it is read as the preset reads it.
 */
export const matchingPreset = async (
  file: ImportFile,
  presets: ReadonlyArray<ImportPreset>,
  signal: AbortSignal,
): Promise<ImportPreset | undefined> => {
  const position = file.tables.indexOf(file.table);
  const isMatch = async ({ spec }: ImportPreset): Promise<boolean> => {
    if (spec.source.format !== file.format.id) return false;
    const reader = readerFor(file, spec.source);
    const isAsRead = file.format.readerWith === undefined || sameReaderChoice(reader, file.reader);
    const tables = isAsRead
      ? file.tables
      : await readFile(file.file, file.format, { reader, signal, maxRows: HEADER_ROWS }).then(
          (read) => read.tables,
          // A file the preset's options can't read is not one it was made for.
          () => [],
        );
    const table = tables[position];
    return (
      table !== undefined &&
      isSameSource(
        spec.fingerprint,
        fingerprintOf(file.format.id, sourceTableFromRegion(table, readOf(spec.source))),
      )
    );
  };
  const matches = await Promise.all(Array.map(presets, isMatch));
  return presets.find((_, index) => matches[index]);
};
