import {
  bytes,
  cell,
  cellToText,
  contentToBytes,
  dateSerial,
  document,
  narrow,
  type ParseError,
  rowEntries,
  rowsOf,
  type SheetCell,
  type SheetRow,
  sparseRow,
  Style,
  styledCell,
  Worksheet,
  worksheetFromRows,
} from '@thomasfosterau/effect-document';
import { makeXlsxReader, makeXlsxWriter, Xlsx } from '@thomasfosterau/effect-document/ooxml/xlsx';
import * as Array from 'effect/Array';
import * as Effect from 'effect/Effect';
import * as HashSet from 'effect/HashSet';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import { parseFormula, precedents, tryParseFormula } from './formula.ts';
import { createSheet, SheetModel } from './model.ts';
import { formatAddress, type Address } from './reference.ts';
import { CellError, DateValue, isErrorCode, parseInput, type CellValue } from './value.ts';

const MESSAGES = {
  unreadable: 'This file is not an XLSX workbook, or it is damaged.',
  encrypted: 'This workbook is protected with a password.',
  tooLarge: 'This workbook is too large to open.',
  noWorksheet: 'This workbook has no such worksheet.',
  unwritable: 'The workbook could not be written.',
};

/** What went wrong, for an app to word itself. */
export type XLSXErrorCode = keyof typeof MESSAGES;

/** Why a workbook could not be read or written: an English message for the user, with the detail in `cause`. */
export class XLSXError extends Error {
  override readonly name = 'XLSXError';
  readonly code: XLSXErrorCode;
  constructor(code: XLSXErrorCode, options?: ErrorOptions) {
    super(MESSAGES[code], options);
    this.code = code;
  }
}

/** A worksheet of a workbook that was read. */
export interface XLSXWorksheet {
  readonly name: string;
  /** Whether the workbook hides it; a spreadsheet lists it only when asked. */
  readonly hidden: boolean;
  /** Makes a sheet of its values and formulas: a new one each time. */
  readonly open: () => SheetModel;
}

export interface XLSXReadOptions {
  /** The fewest rows a sheet has. @defaultValue `100` */
  readonly rows?: number | undefined;
  /** The fewest columns a sheet has. @defaultValue `26` */
  readonly columns?: number | undefined;
  /** Stops the read. */
  readonly signal?: AbortSignal | undefined;
}

export interface XLSXImportOptions extends XLSXReadOptions {
  /** The worksheet to read, by name. @defaultValue the first that isn't hidden */
  readonly worksheet?: string | undefined;
}

export interface XLSXWriteOptions {
  /** The worksheet's name, when writing one sheet. @defaultValue `'Sheet1'` */
  readonly name?: string | undefined;
  /** Stops the write. */
  readonly signal?: AbortSignal | undefined;
}

const run = async <A>(
  effect: Effect.Effect<A, XLSXError>,
  signal: AbortSignal | undefined,
): Promise<A> => {
  signal?.throwIfAborted();
  // An interrupted Effect rejects with its own error, not the signal's reason.
  return Effect.runPromise(effect, signal && { signal }).finally(() => signal?.throwIfAborted());
};

/** `text` as an entry that reads back as that text: `'12` for the text 12. */
const textEntry = (text: string): string => {
  const parsed = parseInput(text);
  return 'value' in parsed && parsed.value === text ? text : `'${text}`;
};

/**
 * The functions of the formula engine that XLSX files spell with a prefix.
 * Others keep theirs, so a function the engine lacks is written back as it was.
 */
const PREFIXED = 'CONCAT|XLOOKUP';
const prefixedCall = new RegExp(`"(?:[^"]|"")*"|_xlfn\\.(${PREFIXED})(?=\\()`, 'giu');
const bareCall = new RegExp(`"(?:[^"]|"")*"|(?<![\\w.])(${PREFIXED})(?=\\s*\\()`, 'giu');

const fromFileFormula = (formula: string): string =>
  formula.replace(prefixedCall, (match, name?: string) => name ?? match);

const toFileFormula = (formula: string): string =>
  formula.replace(bareCall, (match, name?: string) =>
    name === undefined ? match : `_xlfn.${name.toUpperCase()}`,
  );

const DAY = 86_400_000;

/** A whole day as the `DATE` that makes it; one with a time as its serial number, since `DATE` has no time. */
const dateEntry = (date: Date): string =>
  date.getTime() % DAY === 0
    ? `=DATE(${date.getUTCFullYear()},${date.getUTCMonth() + 1},${date.getUTCDate()})`
    : String(dateSerial(date));

const errorEntry = (code: string): string => (isErrorCode(code) ? `=${code}` : textEntry(code));

/** What a person would type for a file's cell; `''` for a blank one. */
const entryOf = (source: SheetCell): string =>
  Match.valueTags(source, {
    CellText: ({ value }) => (value === '' ? '' : textEntry(value)),
    CellNumber: ({ value }) => String(value),
    CellBoolean: ({ value }) => (value ? 'TRUE' : 'FALSE'),
    CellDate: ({ value }) => dateEntry(value),
    CellError: ({ value }) => errorEntry(value),
    CellRichText: (rich) => textEntry(cellToText(rich)),
    CellFormula: ({ formula, result }) =>
      formula === ''
        ? // Excel's data tables have a result and no formula of their own.
          Option.match(result, {
            onNone: () => '',
            onSome: (value) =>
              Predicate.isString(value)
                ? textEntry(value)
                : Predicate.isObject(value)
                  ? errorEntry(value.value)
                  : String(value).toUpperCase(),
          })
        : `=${fromFileFormula(formula)}`,
    CellBlank: () => '',
  });

/** The cells a sheet needs for `entry` at `address`: its own, and any its formula names. */
const reach = ([address, entry]: readonly [Address, string]): readonly Address[] => [
  address,
  ...(entry.startsWith('=')
    ? precedents(parseFormula(entry.slice(1))).map((read) => ('start' in read ? read.start : read))
    : []),
];

const openWorksheet = (source: Worksheet, minRows: number, minColumns: number): SheetModel => {
  const entries = Array.flatMap(rowsOf(source), (row) =>
    rowEntries(row)
      .map(([column, content]) => [{ row: row.index, column }, entryOf(content)] as const)
      .filter(([, entry]) => entry !== ''),
  );
  const size = Array.reduce(
    Array.flatMap(entries, reach),
    { rows: minRows, columns: minColumns },
    ({ rows, columns }, { row, column }) => ({
      rows: Math.max(rows, row + 1),
      columns: Math.max(columns, column + 1),
    }),
  );
  return createSheet({
    ...size,
    cells: Record.fromEntries(entries.map(([address, entry]) => [formatAddress(address), entry])),
  });
};

// Dates are read as dates either way; the sheet shows no other style.
const reader = makeXlsxReader({ cellStyles: Option.some(false) });
const writer = makeXlsxWriter();

const toBytes = (data: Blob | ArrayBuffer | Uint8Array): Effect.Effect<Uint8Array, XLSXError> =>
  data instanceof Blob
    ? Effect.tryPromise({
        try: async () => new Uint8Array(await data.arrayBuffer()),
        catch: (cause) => new XLSXError('unreadable', { cause }),
      })
    : Effect.succeed(data instanceof Uint8Array ? data : new Uint8Array(data));

const readError = (cause: ParseError): XLSXError =>
  new XLSXError(
    Option.contains(cause.code, 'Encrypted')
      ? 'encrypted'
      : Option.contains(cause.code, 'LimitExceeded')
        ? 'tooLarge'
        : 'unreadable',
    { cause },
  );

/**
 * The worksheets of an XLSX workbook, in its order, for the user to pick
 * from. Rejects with an `XLSXError` when `data` isn't a workbook.
 */
export async function readXLSX(
  data: Blob | ArrayBuffer | Uint8Array,
  { rows = 100, columns = 26, signal }: XLSXReadOptions = {},
): Promise<readonly XLSXWorksheet[]> {
  const workbook = await run(
    Effect.flatMap(toBytes(data), (content) =>
      Effect.mapError(reader.read(bytes(content)), readError),
    ),
    signal,
  );
  return workbook.blocks
    .filter((block) => block instanceof Worksheet)
    .map((source) => ({
      name: source.name,
      hidden: Option.isSome(source.visibility),
      open: () => openWorksheet(source, rows, columns),
    }));
}

/**
 * A sheet of one worksheet of an XLSX workbook, its formulas recalculated.
 * Rejects with an `XLSXError` when `data` isn't a workbook or has no such
 * worksheet. `readXLSX` lists every worksheet.
 */
export async function fromXLSX(
  data: Blob | ArrayBuffer | Uint8Array,
  { worksheet, ...options }: XLSXImportOptions = {},
): Promise<SheetModel> {
  const worksheets = await readXLSX(data, options);
  const chosen =
    worksheet === undefined
      ? (worksheets.find(({ hidden }) => !hidden) ?? worksheets[0])
      : worksheets.find(({ name }) => name === worksheet);
  if (!chosen) {
    throw new XLSXError('noWorksheet');
  }
  return chosen.open();
}

const foreign =
  /"(?:[^"]|"")*"|(?:'((?:[^']|'')+)'|([\p{L}_][\p{L}\d_.]*))!|(?<![\w$.:])(?:\$?[a-z]{1,3}:\$?[a-z]{1,3}|\$?\d+:\$?\d+)(?![\w(])/giu;

/**
 * Whether a spreadsheet can read `formula` in a workbook of these worksheets
 * (named in lower case). Excel calls a file damaged when it holds a formula
 * it can't read. Beyond the engine's own syntax this knows references to the
 * workbook's worksheets (`Costs!A1`) and to whole columns and rows (`A:A`).
 */
const isPortable = (formula: string, worksheets: HashSet.HashSet<string>): boolean =>
  !formula.includes('#CIRC!') &&
  tryParseFormula(
    formula.replace(foreign, (match, quoted?: string, bare?: string) => {
      const name = quoted?.replaceAll("''", "'") ?? bare;
      if (name !== undefined) {
        return HashSet.has(worksheets, name.toLowerCase()) ? '' : match;
      }
      return match.startsWith('"') ? match : 'A1:A1';
    }),
  ) !== undefined;

const dateStyle = Style.make({ numberFormat: Option.some('yyyy-mm-dd') });

/** A formula with its value, which a reader that doesn't calculate shows. */
const formulaCell = (formula: string, value: CellValue): SheetCell => {
  if (value instanceof DateValue) {
    return styledCell(cell.formula(formula, value.serial), dateStyle);
  }
  if (value instanceof CellError) {
    // Without a value, a spreadsheet calculates its own on opening: it may have
    // the function this engine lacks, and it has no code for a cycle.
    return value.code === '#CIRC!' || value.code === '#NAME?'
      ? cell.formula(formula)
      : cell.formula(formula, cell.error(value.code));
  }
  return cell.formula(formula, value ?? 0);
};

const literalDate = /^DATE\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/iu;

const valueCell = (value: CellValue): SheetCell => {
  if (value instanceof DateValue) {
    return cell.date(value.toDate());
  }
  if (value instanceof CellError) {
    return cell.error(value.code);
  }
  return Predicate.isNumber(value)
    ? cell.number(value)
    : Predicate.isBoolean(value)
      ? cell.boolean(value)
      : cell.text(value ?? '');
};

const cellFrom = (
  sheet: SheetModel,
  address: Address,
  worksheets: HashSet.HashSet<string>,
): SheetCell => {
  const value = sheet.get(address);
  const formula = sheet.formula(address)?.slice(1);
  if (
    formula === undefined ||
    literalDate.test(formula) ||
    (isErrorCode(formula) && formula !== '#CIRC!')
  ) {
    return valueCell(value);
  }
  return isPortable(formula, worksheets)
    ? formulaCell(toFileFormula(formula), value)
    : cell.text(`=${formula}`);
};

const rowsFrom = (sheet: SheetModel, worksheets: HashSet.HashSet<string>): readonly SheetRow[] =>
  Record.toEntries(Array.groupBy(sheet.addresses(), ({ row }) => String(row)))
    .map(([row, cells]) => [Number(row), cells] as const)
    .toSorted(([first], [second]) => first - second)
    .map(([row, cells]) =>
      sparseRow(
        row,
        cells
          .toSorted((left, right) => left.column - right.column)
          .map((address) => [address.column, cellFrom(sheet, address, worksheets)] as const),
      ),
    );

/**
 * A sheet, or several as named worksheets, as the bytes of an XLSX workbook:
 * values, and formulas with their results. A formula a spreadsheet couldn't
 * read is written as text.
 */
export function toXLSX(
  sheets: SheetModel | readonly { readonly name: string; readonly sheet: SheetModel }[],
  { name = 'Sheet1', signal }: XLSXWriteOptions = {},
): Promise<Uint8Array<ArrayBuffer>> {
  const named = sheets instanceof SheetModel ? [{ name, sheet: sheets }] : sheets;
  const names = HashSet.fromIterable(named.map((entry) => entry.name.toLowerCase()));
  const workbook = Effect.suspend(() =>
    writer.write(
      narrow(
        document(named.map((entry) => worksheetFromRows(entry.name, rowsFrom(entry.sheet, names)))),
        Xlsx,
      ).document,
    ),
  );
  return run(
    workbook.pipe(
      Effect.map((content) => new Uint8Array(contentToBytes(content))),
      Effect.mapError((cause) => new XLSXError('unwritable', { cause })),
    ),
    signal,
  );
}
