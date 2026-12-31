/**
 * The UI's side of the engine: each step's Effect work (detecting and
 * reading a file, building the spec, mapping every row) behind a
 * `(…, signal: AbortSignal) => Promise<T>` function, so the components hold
 * plain state and an app's UI code never runs an Effect itself.
 *
 * It reaches the headless core by the package's own name, as a consumer
 * does: `svelte-package` copies `src/svelte` alone into `dist/svelte`.
 *
 * @module
 */

import {
  applyMapping,
  type ApplyMappingOptions,
  type CellEdit,
  type CellPosition,
  fingerprintOf,
  regionRead,
  sourceTableFromRegion,
  type FieldDescriptor,
  type FieldMapping,
  type ImportSource,
  type ImportSpec,
  type ImportTarget,
  type RowIssue,
  type SourceRead,
  type SourceTable,
} from '@thomasfosterau/components-import';
import {
  bytes,
  detect,
  isTruncated,
  type Content,
  type Detectable,
  type ParseError,
} from '@thomasfosterau/effect-document';
import {
  decodeText,
  detectEncoding,
  ENCODING_NAMES,
} from '@thomasfosterau/effect-document/encoding';
import {
  candidateTables,
  type Document,
  type TableRegion,
} from '@thomasfosterau/effect-document/schema';
import * as Array from 'effect/Array';
import * as DateTime from 'effect/DateTime';
import * as Effect from 'effect/Effect';
import * as Formatter from 'effect/Formatter';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import * as Result from 'effect/Result';
import * as Schema from 'effect/Schema';
import * as Stream from 'effect/Stream';
import * as String from 'effect/String';
import { cellDisplay, choiceGap, mappingOf, type FieldChoices } from './choices.ts';

/**
 * A target struct whose decoding needs no Effect services, which is what the
 * UI can run on its own: every field kind the mapper supports (strings,
 * numbers, booleans, dates, literals) decodes without one.
 */
export type ServiceFreeTarget = Schema.Struct<{
  readonly [key: string]: Schema.Constraint & { readonly DecodingServices: never };
}>;

/** Parses a file's content into a document: what the mapper needs of an effect-document `Reader`. */
export interface ImportReader {
  readonly read: (input: Content) => Effect.Effect<Document, ParseError>;
}

/** How a delimited text file splits into fields: effect-document's `CsvDialect`. */
export interface ImportDialect {
  readonly separator: string;
  readonly linebreak: string;
  readonly wrapper: string;
  readonly doubleWrapper: string;
}

/**
 * The options the mapper builds a reader with: the ones effect-document's
 * delimited text reader (`Csv.makeCsvReader`) takes under the same names,
 * each an `Option` as effect-document 0.6 makes them, so a format's
 * `readerWith` can be that factory itself. A spec records them for a server
 * to read the file the same way.
 */
export interface ImportReaderOptions {
  /** The separator and quote; `None`, the reader's own default. */
  readonly dialect?: Option.Option<ImportDialect>;
  /** Whether rows may have different numbers of fields. */
  readonly allowVariableColumns?: Option.Option<boolean>;
  /** Whether numbers and true or false values are read as such, rather than as text. */
  readonly inferTypes?: Option.Option<boolean>;
  /** A preview read: at most this many records, the rest of the file left unread. */
  readonly maxRows?: Option.Option<number>;
}

/**
 * What the mapper needs of a format: what `detect` needs (its id, sniffer,
 * extensions and MIME types) and a reader. Every effect-document `Format`
 * is one, such as `Csv.format`: its `reader` is an `Option` on both sides.
 *
 * A delimited text format can add `readerWith`, a reader factory, such as
 * `{ ...Csv.format, readerWith: Csv.makeCsvReader }`: the read options step
 * then offers its text encoding, separator, quote, ragged rows and type
 * inference, and previews them on a bounded read.
 */
export interface ImportFormat extends Detectable {
  /** The format's reader, `None` when it has none; an effect-document `Format`'s own `reader`. */
  readonly reader: Option.Option<ImportReader>;
  /** Builds the format's reader with options; its presence offers them to the user. */
  readonly readerWith?: ((options: ImportReaderOptions) => ImportReader) | undefined;
}

/** The field separator to read with: `'auto'` leaves it, and the quote, to the format's reader. */
export type SeparatorChoice = 'auto' | ',' | ';' | '\t';

/** The character a field is quoted with. */
export type QuoteChoice = '"' | "'";

/** How the user chose to read a file whose format has a `readerWith`. */
export interface ReaderChoice {
  /** The text encoding, by its WHATWG name (`'windows-1252'`), or `undefined` to detect it. */
  readonly encoding: string | undefined;
  readonly separator: SeparatorChoice;
  /** Applies when `separator` is not `'auto'`. */
  readonly quote: QuoteChoice;
  /** Whether rows may have different numbers of fields, such as a title line above the table. */
  readonly allowRaggedRows: boolean;
  /** Whether numbers and true or false values are read as such. */
  readonly inferTypes: boolean;
}

/** The first read of a file whose format has a `readerWith`: everything detected, ragged rows allowed. */
export const defaultReaderChoice: ReaderChoice = {
  encoding: undefined,
  separator: 'auto',
  quote: '"',
  allowRaggedRows: true,
  inferTypes: true,
};

/** Whether two reader choices read a file the same way; an absent one is the default. */
export const sameReaderChoice = (
  left: ReaderChoice | undefined,
  right: ReaderChoice | undefined,
): boolean => {
  const firstReaderChoice = left ?? defaultReaderChoice;
  const secondReaderChoice = right ?? defaultReaderChoice;
  return (
    firstReaderChoice.encoding === secondReaderChoice.encoding &&
    firstReaderChoice.separator === secondReaderChoice.separator &&
    (firstReaderChoice.separator === 'auto' ||
      firstReaderChoice.quote === secondReaderChoice.quote) &&
    firstReaderChoice.allowRaggedRows === secondReaderChoice.allowRaggedRows &&
    firstReaderChoice.inferTypes === secondReaderChoice.inferTypes
  );
};

/** The reader options a choice gives, as a format's `readerWith` takes them. */
export const readerOptionsOf = (choice: ReaderChoice): ImportReaderOptions => {
  const options: ImportReaderOptions = {
    allowVariableColumns: Option.some(choice.allowRaggedRows),
    inferTypes: Option.some(choice.inferTypes),
  };
  if (choice.separator === 'auto') return options;
  const dialect: ImportDialect = {
    separator: choice.separator,
    linebreak: '\n',
    wrapper: choice.quote,
    doubleWrapper: `${choice.quote}${choice.quote}`,
  };
  return { ...options, dialect: Option.some(dialect) };
};

/** A format `detect` found the file may be, with why. */
export interface DetectedFormat {
  readonly format: ImportFormat;
  /** From 0 to 1. */
  readonly confidence: number;
  /** The sniffer's reason, for the UI to show. */
  readonly evidence: string;
}

/** A chosen file, read: its format and its candidate tables, one of them chosen. */
export interface ImportFile {
  readonly file: File;
  /** The formats the file may be, most likely first; `format` is one of them. */
  readonly candidates: ReadonlyArray<DetectedFormat>;
  readonly format: ImportFormat;
  /** Every table in the file, in document order (one for a CSV). */
  readonly tables: ReadonlyArray<TableRegion>;
  /** The table to import, one of `tables`. */
  readonly table: TableRegion;
  /** How the file was read, when its format has a `readerWith`. */
  readonly reader?: ReaderChoice | undefined;
  /** The text encoding the file was decoded with, when its format has a `readerWith`. */
  readonly encoding?: string | undefined;
}

/** A row that did not decode, and why. */
export interface InvalidRow {
  /** The source row's index. */
  readonly row: number;
  readonly issues: ReadonlyArray<RowIssue>;
}

/** Every row of a table, mapped: the records in row order, and the rows that did not decode. */
export interface MappedTable<A> {
  readonly records: ReadonlyArray<A>;
  /** The source row index of each of `records`, in the same order. */
  readonly recordRows: ReadonlyArray<number>;
  readonly invalid: ReadonlyArray<InvalidRow>;
}

/**
 * What happens to rows that do not decode: `'block'` (submitting needs none),
 * `'exclude'` (they are left out, and their row indexes passed as
 * `excluded`) or `'allow'` (they are passed on in `invalid`).
 */
export type InvalidRowPolicy = 'block' | 'exclude' | 'allow';

/** What the mapper hands the app's `onSubmit`. */
export interface ImportResult<A> {
  /** The decoded records, in row order: values of the target's Schema type. */
  readonly records: ReadonlyArray<A>;
  /** The source row indexes left out: by the user in the review, and under `invalidRows: 'exclude'` those with issues. */
  readonly excluded: ReadonlyArray<number>;
  /** The rows that did not decode, under `invalidRows: 'allow'`; empty otherwise. */
  readonly invalid: ReadonlyArray<InvalidRow>;
  /** The spec the rows were mapped with, for the app to store or to replay on its server. */
  readonly spec: ImportSpec;
  /** The user's cell fixes, applied before mapping; pass them to `applyMapping` to replay the import. */
  readonly edits: ReadonlyArray<CellEdit>;
}

/** Why a step could not go on: a message for the user. */
export class StepError extends Error {
  override readonly name = 'StepError';
}

/** A failure's reason for the user: a `ParseError`'s `reason` (its `message` is empty), or its message. */
const reasonOf = (error: { readonly message: string }): string =>
  Predicate.hasProperty(error, 'reason') && Predicate.isString(error.reason) && error.reason !== ''
    ? error.reason
    : error.message;

/** Runs a step's Effect as a promise, its failure's reason as a {@link StepError}. */
const run = <A, E extends { readonly message: string }>(
  effect: Effect.Effect<A, E>,
  signal: AbortSignal,
): Promise<A> =>
  Effect.runPromise(effect.pipe(Effect.mapError((error) => new StepError(reasonOf(error)))), {
    signal,
  });

/** The `accept` attribute for these formats: each extension with its dot. */
export const acceptOf = (formats: ReadonlyArray<ImportFormat>): string =>
  Array.dedupe(
    Array.flatMap(formats, (format) => Array.map(format.extensions ?? [], (ext) => `.${ext}`)),
  ).join(',');

/** `file`'s bytes, read inside the step so its signal can stop the read. */
const fileBytes = (file: File): Effect.Effect<Uint8Array, StepError> =>
  Effect.tryPromise({
    try: () => file.arrayBuffer(),
    catch: () => new StepError(`"${file.name}" could not be read.`),
  }).pipe(Effect.map((buffer) => new Uint8Array(buffer)));

/**
 * The formats `file` may be, most likely first, by its bytes (its name and
 * type only break ties). Empty when none of `formats` recognises it.
 */
export const detectFile = (
  file: File,
  formats: ReadonlyArray<ImportFormat>,
  signal: AbortSignal,
): Promise<ReadonlyArray<DetectedFormat>> =>
  run(
    Effect.flatMap(fileBytes(file), (data) =>
      detect(bytes(data), {
        formats,
        hints: Option.some({ fileName: Option.some(file.name), mimeType: Option.some(file.type) }),
      }),
    ),
    signal,
  );

/** A file, read: its candidate tables, and how. */
export interface FileRead {
  /** Every table in the file, in document order. */
  readonly tables: ReadonlyArray<TableRegion>;
  /** The text encoding the file was decoded with, when its format has a `readerWith`. */
  readonly encoding: string | undefined;
  /** Whether a `maxRows` read left rows out. */
  readonly truncated: boolean;
}

/** `data` as text in `encoding`, or the encoding it looks like, with the encoding used. */
const decoded = (
  data: Uint8Array,
  encoding: string | undefined,
): Effect.Effect<
  { readonly content: Content; readonly encoding: string },
  StepError | ParseError
> =>
  Effect.gen(function* () {
    const name = yield* Option.match(Option.fromUndefinedOr(encoding), {
      onNone: () => Effect.map(detectEncoding(bytes(data)), (found) => found.encoding),
      onSome: (wanted) =>
        Effect.fromOption(Array.findFirst(ENCODING_NAMES, (known) => known === wanted)).pipe(
          Effect.mapError(() => new StepError(`"${wanted}" is not a text encoding.`)),
        ),
    });
    const content = yield* decodeText(bytes(data), { encoding: name });

    return { content, encoding: name };
  });

/**
 * Reads `file` as `format` and lists its candidate tables. A format with a
 * `readerWith` is read with `reader` (the default choice when omitted), at
 * most `maxRows` records when that is set; any other with its `reader`.
 * Rejects with a {@link StepError} when the format has no reader or the
 * read fails.
 */
export const readFile = (
  file: File,
  format: ImportFormat,
  options: {
    readonly signal: AbortSignal;
    readonly reader?: ReaderChoice | undefined;
    readonly maxRows?: number | undefined;
  },
): Promise<FileRead> => {
  const plainRead = (data: Uint8Array): Effect.Effect<FileRead, StepError | ParseError> =>
    Option.match(format.reader, {
      onNone: () => Effect.fail(new StepError(`There is no reader for the format "${format.id}".`)),
      onSome: (reader) =>
        Effect.map(reader.read(bytes(data)), (doc) => ({
          tables: candidateTables(doc),
          encoding: undefined,
          truncated: false,
        })),
    });
  const reading = (data: Uint8Array): Effect.Effect<FileRead, StepError | ParseError> =>
    Option.match(Option.fromUndefinedOr(format.readerWith), {
      onNone: () => plainRead(data),
      onSome: (readerWith) =>
        Effect.gen(function* () {
          const choice = options.reader ?? defaultReaderChoice;
          const text = yield* decoded(data, choice.encoding);
          const readerOptions = readerOptionsOf(choice);
          const reader = readerWith(
            options.maxRows === undefined
              ? readerOptions
              : { ...readerOptions, maxRows: Option.some(options.maxRows) },
          );
          const doc = yield* reader.read(text.content);

          return {
            tables: candidateTables(doc),
            encoding: text.encoding,
            truncated: isTruncated(doc),
          };
        }),
    });
  return run(Effect.flatMap(fileBytes(file), reading), options.signal);
};

/**
 * Where a table's header is, to start the field map with: the region's own
 * guess (`regionRead`), except that a table whose first row is all non-empty
 * text is read as having a header even when the file does not say so. A
 * worksheet's guess needs a typed column to tell a header from data, and a
 * CSV whose every column is text (names, emails, codes) is common; a Word
 * table has a declared header only when its author marked the row to repeat
 * on each page. The user can still turn the header off.
 */
export const defaultRead = (region: TableRegion): SourceRead => {
  const guess = regionRead(region);
  if (guess.headerRow !== undefined) return guess;
  const first = Array.head(sourceTableFromRegion(region, { skipRows: 0 }).rows);
  const isHeaderLike = Option.exists(
    first,
    (row) =>
      row.index === 0 &&
      Array.isReadonlyArrayNonEmpty(row.cells) &&
      Array.every(row.cells, (cell) => Predicate.isString(cell) && cell.trim() !== ''),
  );
  return isHeaderLike ? { headerRow: 0, skipRows: 0 } : guess;
};

/** How many of a table's first cells {@link firstCells} gives. */
const FIRST_CELLS = 3;

/** The texts at the start of a table's first row, to tell tables without a name apart. */
export const firstCells = (region: TableRegion): ReadonlyArray<string> =>
  Array.head(sourceTableFromRegion(region, { skipRows: 0 }).rows).pipe(
    Option.map(({ cells }) => Array.map(cells, (cell) => cellDisplay(cell).trim())),
    Option.map(Array.filter(String.isNonEmpty)),
    Option.map(Array.take(FIRST_CELLS)),
    Option.getOrElse(Array.empty<string>),
  );

/**
 * `read` with its header row on or off. Turned on, a header the read
 * already placed stays where it is, and otherwise it is the first row kept.
 */
export const withHeaderRow = (read: SourceRead, on: boolean): SourceRead =>
  on ? { headerRow: read.headerRow ?? 0, skipRows: read.skipRows } : { skipRows: read.skipRows };

/** `read` skipping `skipRows` rows, a whole number from 0; an empty or invalid entry is 0. */
export const withSkipRows = (read: SourceRead, skipRows: number | undefined): SourceRead => {
  const skip = Option.fromUndefinedOr(skipRows).pipe(
    Option.filter(Number.isFinite),
    Option.map((value) => Math.max(0, Math.trunc(value))),
    Option.getOrElse(() => 0),
  );
  return read.headerRow === undefined
    ? { skipRows: skip }
    : { headerRow: read.headerRow, skipRows: skip };
};

/** The spec's `source`: the file's format and table, and how it is read. */
const sourceOf = (source: ImportFile, read: SourceRead): ImportSource => {
  const base = {
    format: source.format.id,
    readerOptions: source.reader === undefined ? {} : readerOptionsOf(source.reader),
    table: source.table.locator,
    skipRows: read.skipRows,
  };
  const encoded = source.encoding === undefined ? base : { ...base, encoding: source.encoding };
  return read.headerRow === undefined ? encoded : { ...encoded, headerRow: read.headerRow };
};

/** The spec for a file, its read and the field choices. */
export const specFor = (
  source: ImportFile,
  read: SourceRead,
  table: SourceTable,
  choices: FieldChoices,
): ImportSpec => ({
  version: 1,
  source: sourceOf(source, read),
  fields: Record.map(choices, (choice) => mappingOf(table, choice)),
  fingerprint: fingerprintOf(source.format.id, table),
});

/** What running a mapping takes: the signal that stops it, and the app's own transforms. */
interface MappingOptions {
  readonly signal: AbortSignal;
  readonly transforms?: ApplyMappingOptions['transforms'];
  /** The user's cell fixes. */
  readonly edits?: ReadonlyArray<CellEdit>;
}

const engineOptions = ({ transforms, edits = [] }: MappingOptions): ApplyMappingOptions =>
  transforms === undefined ? { edits } : { edits, transforms };

/** How many rows {@link mapTable} maps between progress reports. */
const PROGRESS_EVERY = 250;

/**
 * Maps every row of `table` with `spec`, reporting how many rows are done
 * after each batch. Rejects with a {@link StepError} when the spec cannot be
 * applied at all.
 */
export const mapTable = <S extends ServiceFreeTarget>(
  target: ImportTarget<S>,
  spec: ImportSpec,
  table: SourceTable,
  options: MappingOptions & { readonly onProgress?: (done: number) => void },
): Promise<MappedTable<S['Type']>> => {
  const records: Array<S['Type']> = [];
  const recordRows: Array<number> = [];
  const invalid: Array<InvalidRow> = [];
  const mapping = applyMapping(target, spec, table, engineOptions(options)).pipe(
    Stream.grouped(PROGRESS_EVERY),
    Stream.runForEach((batch) =>
      Effect.andThen(
        Effect.sync(() => {
          Array.forEach(batch, ({ row, result }) =>
            Result.match(result, {
              onSuccess: (record) => {
                records.push(record);
                recordRows.push(row);
              },
              onFailure: (issues) => {
                invalid.push({ row, issues });
              },
            }),
          );
          options.onProgress?.(records.length + invalid.length);
        }),
        Effect.yieldNow,
      ),
    ),
    Effect.as({ records, recordRows, invalid }),
  );
  return run(mapping, options.signal);
};

/** Maps one row of `table` again, as {@link mapTable} maps them all. */
export const mapRow = <S extends ServiceFreeTarget>(
  target: ImportTarget<S>,
  spec: ImportSpec,
  table: SourceTable,
  row: number,
  options: MappingOptions,
): Promise<MappedTable<S['Type']>> =>
  mapTable(
    target,
    spec,
    { ...table, rows: Array.filter(table.rows, ({ index }) => index === row) },
    options,
  );

/** What a field takes from the first rows of a table. */
export interface FieldSample {
  /** Each row's value as text, or the source cell's when it does not fit the field; empty ones left out. */
  readonly values: ReadonlyArray<string>;
  /** Why the first row that does not fit the field doesn't. */
  readonly issue: string | undefined;
}

/** The target's one field, as a target of its own. */
const oneField = <S extends ServiceFreeTarget>(
  target: ImportTarget<S>,
  field: FieldDescriptor,
): ImportTarget<ServiceFreeTarget> => ({
  schema: Schema.Struct(Record.filter(target.schema.fields, (_, key) => key === field.key)),
  descriptor: { fields: [field] },
});

/** What `mapping` gives a field on the first `rows` rows; fails when it cannot be applied. */
const sampled = <S extends ServiceFreeTarget>(
  target: ImportTarget<S>,
  field: FieldDescriptor,
  mapping: FieldMapping,
  table: SourceTable,
  options: MappingOptions & { readonly rows: number },
): Effect.Effect<FieldSample, StepError> => {
  const rows = Array.take(table.rows, options.rows);
  const cellText = ({ row, column }: CellPosition): string =>
    Array.findFirst(rows, ({ index }) => index === row).pipe(
      Option.match({ onNone: () => '', onSome: ({ cells }) => cellDisplay(cells[column]) }),
    );
  const spec: ImportSpec = {
    version: 1,
    source: { format: '', readerOptions: {}, table: [], skipRows: 0 },
    fields: { [field.key]: mapping },
    fingerprint: fingerprintOf('', table),
  };
  return applyMapping(
    oneField(target, field),
    spec,
    { ...table, rows },
    engineOptions(options),
  ).pipe(
    Stream.runCollect,
    Effect.map((mapped): FieldSample => {
      const texts = Array.map(mapped, ({ result }) =>
        Result.match(result, {
          onSuccess: (record) =>
            Option.match(Option.fromNullishOr(record[field.key]), {
              onNone: () => '',
              onSome: (value) => {
                if (Predicate.isString(value)) return value;
                if (Predicate.isDate(value)) return cellDisplay(value);
                return DateTime.isDateTime(value)
                  ? DateTime.formatIso(value)
                  : Formatter.format(value);
              },
            }),
          onFailure: ([issue]) => Option.match(issue.cell, { onNone: () => '', onSome: cellText }),
        }),
      );
      const failure = Array.head(
        Array.getSomes(Array.map(mapped, (row) => Result.getFailure(row.result))),
      );
      return {
        values: Array.filter(Array.map(texts, String.trim), String.isNonEmpty),
        issue: Option.getOrUndefined(Option.map(failure, ([first]) => first.message)),
      };
    }),
    Effect.mapError((error) => new StepError(reasonOf(error))),
  );
};

/**
 * What `mapping` gives a field on the first `rows` rows of `table`. Rejects
 * with a {@link StepError} when the mapping cannot be applied at all.
 */
export const sampleField = <S extends ServiceFreeTarget>(
  target: ImportTarget<S>,
  field: FieldDescriptor,
  mapping: FieldMapping,
  table: SourceTable,
  options: MappingOptions & { readonly rows: number },
): Promise<FieldSample> => run(sampled(target, field, mapping, table, options), options.signal);

/** Whether every field's choice is complete and can be applied to `table`. */
export const canMap = <S extends ServiceFreeTarget>(
  target: ImportTarget<S>,
  choices: FieldChoices,
  table: SourceTable,
  options: MappingOptions,
): Promise<boolean> => {
  const checks = Effect.forEach(
    target.descriptor.fields,
    (field) => {
      const choice = choices[field.key];
      if (choiceGap(field, choice) !== undefined) return Effect.succeed(false);
      if (choice === undefined) return Effect.succeed(true);
      const mapping = mappingOf(table, choice);
      return Effect.isSuccess(sampled(target, field, mapping, table, { ...options, rows: 0 }));
    },
    { concurrency: 1 },
  );
  return run(
    Effect.map(checks, (oks) => Array.every(oks, (ok) => ok)),
    options.signal,
  );
};
