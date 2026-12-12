import { CalendarDate } from '@internationalized/date';

type Part = 'day' | 'month' | 'year';

/** The order `locale` writes a numeric date in, from `Intl.DateTimeFormat#formatToParts`. */
function dateOrder(locale: string): readonly Part[] {
  const parts = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(new Date(2000, 10, 22));
  return parts.flatMap(({ type }) =>
    type === 'day' || type === 'month' || type === 'year' ? [type] : [],
  );
}

/** The date `(year, month, day)` names, or `undefined` when no such day exists (31 February). */
const realDate = (year: number, month: number, day: number): CalendarDate | undefined => {
  if (year < 1000 || month < 1 || month > 12 || day < 1) return undefined;
  const date = new CalendarDate(year, month, day);
  return date.year === year && date.month === month && date.day === day ? date : undefined;
};

/**
 * A pasted date: ISO `YYYY-MM-DD` (a time after it is ignored), or three
 * numbers in `locale`'s order with a four-digit year (`31/12/2026` in
 * en-AU, `12/31/2026` in en-US). `undefined` for anything else, including a
 * day that doesn't exist.
 */
export function parsePastedDate(text: string, locale: string): CalendarDate | undefined {
  const trimmed = text.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(trimmed);
  if (iso !== null) return realDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const numbers = /^(\d{1,4})\D+(\d{1,4})\D+(\d{1,4})$/.exec(trimmed);
  if (numbers === null) return undefined;
  const order = dateOrder(locale);
  if (order.length !== 3) return undefined;
  const value = (part: Part): number => Number(numbers[order.indexOf(part) + 1]);
  const yearText = numbers[order.indexOf('year') + 1] ?? '';
  if (yearText.length !== 4) return undefined;
  return realDate(value('year'), value('month'), value('day'));
}
