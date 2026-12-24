import * as DateTime from 'effect/DateTime';
import * as Option from 'effect/Option';

/**
 * An ISO 8601 string or epoch milliseconds as a `Date`. A string with no
 * offset is read as UTC, not in the machine's own zone as `new Date` reads
 * it, so a chart is the same everywhere.
 */
export const parseDate = (value: number | string): Option.Option<Date> =>
  Option.map(DateTime.make(value), DateTime.toDateUtc);
