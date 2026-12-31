/**
 * A cell's text read as the field's kind says, under a mapping's
 * `ParseOptions`: into the canonical text the StringTree codec decodes, or
 * the reason it can't be.
 *
 * @module
 */

import * as Array from 'effect/Array';
import * as BigDecimal from 'effect/BigDecimal';
import * as DateTime from 'effect/DateTime';
import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Record from 'effect/Record';
import * as Result from 'effect/Result';
import * as String from 'effect/String';
import type { ParseOptions } from './spec.ts';
import type { FieldKind } from './target.ts';

/** Turns a cell's text into its canonical text, or says why it can't. */
export type ParseText = (text: string) => Result.Result<string, string>;

const escapeRegExp = (text: string): string => text.replace(/[\\^$.*+?()[\]{}|/-]/gu, '\\$&');

const quoted = (texts: ReadonlyArray<string>): string =>
  Array.join(
    Array.map(texts, (text) => `"${text}"`),
    ' or ',
  );

const hasNumberOptions = (parse: ParseOptions): boolean =>
  parse.decimalChar !== undefined || parse.groupChar !== undefined || parse.percent === true;

/**
 * Reads a number written with the options' separators. A text with any other
 * separator is refused rather than misread: `1.234` under a decimal comma is
 * not 1.234.
 */
const parseNumber = (parse: ParseOptions): ParseText => {
  const { decimalChar = '.', groupChar, percent = false } = parse;
  const group = groupChar === undefined ? '' : `(?:${escapeRegExp(groupChar)}\\d+)*`;
  const decimal = escapeRegExp(decimalChar);
  const pattern = new RegExp(
    `^([+-]?)(\\d+${group})?(?:${decimal}(\\d*))?(e[+-]?\\d+)?\\s*(%)?$`,
    'iu',
  );
  const refused = (text: string) =>
    Result.fail(
      `Expected a number such as "1${groupChar ?? ''}234${decimalChar}5${percent ? '%' : ''}", got "${text}"`,
    );
  return (text) => {
    const match = pattern.exec(String.trim(text));
    if (match === null) return refused(text);
    const [, sign = '', whole = '', fraction = '', exponent = '', sigil] = match;
    if (whole + fraction === '' || (sigil !== undefined && !percent)) return refused(text);
    const digits = groupChar === undefined ? whole : whole.replaceAll(groupChar, '');
    const number = `${sign}${digits === '' ? '0' : digits}${fraction === '' ? '' : `.${fraction}`}${exponent}`;
    if (sigil === undefined) return Result.succeed(number);
    return BigDecimal.fromString(number).pipe(
      Option.map((value) =>
        globalThis.String(BigDecimal.toNumberUnsafe(BigDecimal.multiply(value, hundredth))),
      ),
      Result.fromOption(() => `Expected a percentage, got "${text}"`),
    );
  };
};

const hundredth = BigDecimal.make(1n, 2);

const parseBoolean = (parse: ParseOptions): ParseText => {
  const { booleans = ['true', 'false'], booleansCaseSensitive = false } = parse;
  if (booleans === false) {
    return (text) => Result.fail(`Expected a true or false value, got the text "${text}"`);
  }
  const fold = booleansCaseSensitive ? (text: string) => text : String.toLowerCase;
  const [yes, no] = booleans;
  return (text) => {
    if (fold(text) === fold(yes)) return Result.succeed('true');
    if (fold(text) === fold(no)) return Result.succeed('false');
    return Result.fail(`Expected ${quoted(booleans)}, got "${text}"`);
  };
};

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

type DatePart = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second';

interface DateToken {
  readonly name: string;
  readonly part: DatePart;
  readonly pattern: string;
  readonly read: (text: string) => number;
}

/** A two-digit year as POSIX reads it: 69 to 99 are the 1900s, 00 to 68 the 2000s. */
const shortYear = (text: string): number => Number(text) + (Number(text) >= 69 ? 1900 : 2000);

const monthNamed = (text: string): number =>
  Array.findFirstIndex(MONTHS, String.startsWith(String.toLowerCase(text))).pipe(
    Option.match({ onNone: () => 0, onSome: (index) => index + 1 }),
  );

/** The tokens a date pattern is written in; every other character stands for itself. */
const DATE_TOKENS: ReadonlyArray<DateToken> = [
  { name: 'YYYY', part: 'year', pattern: '\\d{4}', read: Number },
  { name: 'YY', part: 'year', pattern: '\\d{2}', read: shortYear },
  { name: 'MMMM', part: 'month', pattern: Array.join(MONTHS, '|'), read: monthNamed },
  {
    name: 'MMM',
    part: 'month',
    pattern: Array.join(Array.map(MONTHS, String.slice(0, 3)), '|'),
    read: monthNamed,
  },
  { name: 'MM', part: 'month', pattern: '\\d{2}', read: Number },
  { name: 'M', part: 'month', pattern: '\\d{1,2}', read: Number },
  { name: 'DD', part: 'day', pattern: '\\d{2}', read: Number },
  { name: 'D', part: 'day', pattern: '\\d{1,2}', read: Number },
  { name: 'HH', part: 'hour', pattern: '\\d{2}', read: Number },
  { name: 'H', part: 'hour', pattern: '\\d{1,2}', read: Number },
  { name: 'mm', part: 'minute', pattern: '\\d{2}', read: Number },
  { name: 'ss', part: 'second', pattern: '\\d{2}', read: Number },
];

/** Matches a token, a longer one before its own prefix, as {@link DATE_TOKENS} lists them. */
const TOKEN = new RegExp(
  Array.join(
    Array.map(DATE_TOKENS, ({ name }) => name),
    '|',
  ),
  'gu',
);

/** One date pattern, compiled: the instant (UTC) a text written in it names. */
type DateReader = (text: string) => Option.Option<DateTime.Utc>;

/** The parts as an instant in UTC, unless they name no real one (30 February, 25:00). */
const realDate = (parts: Readonly<Record<DatePart, number>>): Option.Option<DateTime.Utc> =>
  DateTime.make({ ...parts, millisecond: 0 }).pipe(
    Option.map(DateTime.toUtc),
    Option.filter((date) => {
      const actual = DateTime.toPartsUtc(date);
      return Array.every(Record.toEntries(parts), ([part, value]) => actual[part] === value);
    }),
  );

/** The reader a pattern compiles to; none when it doesn't say the year, month and day once each. */
const dateReader = (pattern: string): Option.Option<DateReader> => {
  const tokens = Array.filter(
    Array.map(pattern.match(TOKEN) ?? [], (name) =>
      DATE_TOKENS.find((token) => token.name === name),
    ),
    Predicate.isNotUndefined,
  );
  const count = (part: DatePart): number =>
    Array.length(Array.filter(tokens, (token) => token.part === part));
  const isComplete =
    Array.every(['year', 'month', 'day'] as const, (part) => count(part) === 1) &&
    Array.every(['hour', 'minute', 'second'] as const, (part) => count(part) <= 1);
  if (!isComplete) return Option.none();
  const literals = pattern.split(TOKEN).map(escapeRegExp);
  const source = Array.join(
    Array.map(literals, (literal, index) => {
      const token = tokens[index];
      return token === undefined ? literal : `${literal}(${token.pattern})`;
    }),
    '',
  );
  const regExp = new RegExp(`^${source}$`, 'iu');
  return Option.some((text) =>
    Option.fromNullOr(regExp.exec(String.trim(text))).pipe(
      Option.flatMap(([, ...values]) => {
        const read = Record.fromEntries(
          Array.map(
            tokens,
            (token, index) => [token.part, token.read(values[index] ?? '')] as const,
          ),
        );
        return realDate({ year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0, ...read });
      }),
    ),
  );
};

/** Reads a date written in the first of `patterns` it fits; fails with the pattern that is no date pattern. */
const parseDate = (patterns: ReadonlyArray<string>): Result.Result<ParseText, string> =>
  Result.map(
    Result.all(
      Array.map(patterns, (pattern) =>
        Result.fromOption(
          dateReader(pattern),
          () => `the date pattern "${pattern}" does not have one year, one month and one day`,
        ),
      ),
    ),
    (readers): ParseText =>
      (text) =>
        Array.findFirst(readers, (read) => read(text)).pipe(
          Option.map(DateTime.formatIso),
          Result.fromOption(() => `Expected a date written as ${quoted(patterns)}, got "${text}"`),
        ),
  );

const asWritten: ParseText = Result.succeed;

/** How a number field reads its text: as written, unless an option says how numbers are written. */
const numberText = (parse: ParseOptions): Result.Result<ParseText, string> => {
  if (!hasNumberOptions(parse)) return Result.succeed(asWritten);
  return parse.groupChar === (parse.decimalChar ?? '.')
    ? Result.fail('its numbers have the same decimal and digit-group separator')
    : Result.succeed(parseNumber(parse));
};

const dateText = ({ datePatterns }: ParseOptions): Result.Result<ParseText, string> =>
  datePatterns === undefined ? Result.succeed(asWritten) : parseDate(datePatterns);

/**
 * How a field of `kind` reads its cells' text under `parse`; fails with what
 * is wrong with the options. Options for another kind have no effect, and a
 * field with none for its own reads the text as its Schema does.
 */
export const parseTextFor = (
  kind: FieldKind,
  parse: ParseOptions,
): Result.Result<ParseText, string> =>
  Match.value(kind).pipe(
    Match.when('boolean', () => Result.succeed(parseBoolean(parse))),
    Match.when('date', () => dateText(parse)),
    Match.whenOr('number', 'integer', () => numberText(parse)),
    Match.orElse(() => Result.succeed(asWritten)),
  );
