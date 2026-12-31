/**
 * The edge between the date family's public values (Effect's `DateTime`, a
 * `Date`, an ISO string, or bits-ui's own `DateValue`) and the `DateValue`
 * bits-ui works in. A component converts its props in, and a changed value
 * out in the kind the caller passed.
 *
 * @module
 */

import {
  CalendarDate,
  CalendarDateTime,
  parseDate,
  parseDateTime,
  type DateValue,
} from '@internationalized/date';
import * as DateTime from 'effect/DateTime';
import * as Match from 'effect/Match';
import * as Predicate from 'effect/Predicate';

/**
 * A date the date components take: Effect's `DateTime`, a `Date` (read in the
 * local time zone), an ISO string (`'2026-12-11'`, or `'2026-12-11T09:30'`
 * with a time), or `@internationalized/date`'s `DateValue`.
 */
export type DateInput = DateTime.DateTime | Date | string | DateValue;

/** Which kind of `DateInput` a component gives back when it has none to copy. */
export type DateKind = 'datetime' | 'date' | 'iso' | 'datevalue';

/** The kind to give back, and for a zoned `DateTime` its zone. */
export interface DateOrigin {
  readonly kind: DateKind;
  readonly timeZone: string | undefined;
}

/** Where a value's kind comes from: `input`, or `fallback` when there is no input to copy. */
export function originOf(input: DateInput | undefined, fallback: DateKind): DateOrigin {
  if (input === undefined) return { kind: fallback, timeZone: undefined };
  if (DateTime.isDateTime(input)) {
    return {
      kind: 'datetime',
      timeZone: DateTime.isZoned(input) ? DateTime.zoneToString(input.zone) : undefined,
    };
  }
  if (input instanceof Date) return { kind: 'date', timeZone: undefined };
  if (Predicate.isString(input)) return { kind: 'iso', timeZone: undefined };
  return { kind: 'datevalue', timeZone: undefined };
}

interface Parts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

const fromParts = (parts: Parts, withTime: boolean): DateValue =>
  withTime
    ? new CalendarDateTime(
        parts.year,
        parts.month,
        parts.day,
        parts.hour,
        parts.minute,
        parts.second,
      )
    : new CalendarDate(parts.year, parts.month, parts.day);

/**
 * `input` as the `DateValue` bits-ui takes. A zoned `DateTime` keeps its own
 * calendar day; a UTC one is read in UTC. `withTime` keeps the time of day,
 * for a field whose `granularity` is finer than a day.
 */
export function toDateValue(input: DateInput, withTime = false): DateValue {
  if (DateTime.isDateTime(input)) {
    return fromParts(
      DateTime.isZoned(input) ? DateTime.toParts(input) : DateTime.toPartsUtc(input),
      withTime,
    );
  }
  if (input instanceof Date) {
    return fromParts(
      {
        year: input.getFullYear(),
        month: input.getMonth() + 1,
        day: input.getDate(),
        hour: input.getHours(),
        minute: input.getMinutes(),
        second: input.getSeconds(),
      },
      withTime,
    );
  }
  if (Predicate.isString(input)) {
    return withTime && input.includes('T')
      ? parseDateTime(input.slice(0, 19))
      : parseDate(input.slice(0, 10));
  }
  return input;
}

/** `toDateValue` for a value that may be absent. */
export function toOptionalDateValue(
  input: DateInput | undefined,
  withTime = false,
): DateValue | undefined {
  return input === undefined ? undefined : toDateValue(input, withTime);
}

/** The time-of-day parts of `value`, zero for a plain date. */
const timeOf = (value: DateValue): Pick<Parts, 'hour' | 'minute' | 'second'> =>
  'hour' in value
    ? { hour: value.hour, minute: value.minute, second: value.second }
    : { hour: 0, minute: 0, second: 0 };

/**
 * `value` in the kind `origin` names: a `DateTime` at midnight UTC (or in the
 * caller's zone), a `Date` at local midnight, an ISO string, or the
 * `DateValue` itself. Times of day carry through when `value` has one.
 */
export function fromDateValue(value: DateValue, origin: DateOrigin): DateInput {
  const { hour, minute, second } = timeOf(value);
  const parts = { year: value.year, month: value.month, day: value.day, hour, minute, second };
  return Match.value(origin.kind).pipe(
    Match.when('datetime', (): DateInput =>
      origin.timeZone === undefined
        ? DateTime.makeUnsafe(parts)
        : DateTime.makeZonedUnsafe(parts, { timeZone: origin.timeZone, adjustForTimeZone: true }),
    ),
    Match.when(
      'date',
      () => new Date(value.year, value.month - 1, value.day, hour, minute, second),
    ),
    Match.when('iso', () => value.toString()),
    Match.when('datevalue', () => value),
    Match.exhaustive,
  );
}

/**
 * `fromDateValue` typed as the caller's own kind. `origin` must have been
 * taken (by `originOf`) from a value of type `T`, or from a `valueType` that
 * names `T`'s kind: that is the one invariant the components keep.
 */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- the caller names the kind it binds.
export function inKindOf<T extends DateInput>(origin: DateOrigin): (value: DateValue) => T {
  // SAFETY: `fromDateValue` returns the kind `origin` names, which is `T`'s kind.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion, effect/casting-awareness
  return (value) => fromDateValue(value, origin) as T;
}

/**
 * A day predicate written against the caller's kind, as one bits-ui calls
 * with a `DateValue`.
 */
export function dayPredicate<T extends DateInput>(
  predicate: ((date: T) => boolean) | undefined,
  toCallerKind: (value: DateValue) => T,
): ((date: DateValue) => boolean) | undefined {
  return predicate === undefined ? undefined : (date) => predicate(toCallerKind(date));
}

/**
 * One value's two-way binding between the caller's kind and bits-ui's
 * `DateValue`. It hands bits-ui back the same `DateValue` object it last
 * received while the caller's value is the one it produced, so a write and
 * the read that follows don't look like a fresh change.
 */
export interface DateBridge<T extends DateInput> {
  /** The caller's value as bits-ui takes it. */
  read(value: T | undefined, withTime: boolean): DateValue | undefined;
  /** bits-ui's new value in the caller's kind. */
  write(next: DateValue | undefined, origin: DateOrigin): T | undefined;
}

/** The last value a `DateBridge` wrote, and the `DateValue` it came from. */
interface LastWrite<T> {
  written: T | undefined;
  received: DateValue | undefined;
}

/** Make a `DateBridge`; one per bound value. */
export function createDateBridge<T extends DateInput>(): DateBridge<T> {
  const last: LastWrite<T> = { written: undefined, received: undefined };
  return {
    read(value, withTime) {
      if (value !== undefined && value === last.written) return last.received;
      return toOptionalDateValue(value, withTime);
    },
    write(next, origin) {
      const written = next === undefined ? undefined : inKindOf<T>(origin)(next);
      last.written = written;
      last.received = next;
      return written;
    },
  };
}
