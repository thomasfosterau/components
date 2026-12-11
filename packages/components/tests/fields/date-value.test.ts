import * as DateTime from 'effect/DateTime';
import { CalendarDate, CalendarDateTime } from '@internationalized/date';
import { expect, test } from 'vite-plus/test';
import { fromDateValue, originOf, toDateValue } from '../../src/lib/fields/date-value.ts';

test('a time of day carries through only when asked for', () => {
  const morning = DateTime.makeUnsafe({ year: 2026, month: 12, day: 11, hour: 9, minute: 30 });
  expect(toDateValue(morning).toString()).toBe('2026-12-11');
  expect(toDateValue(morning, true).toString()).toBe('2026-12-11T09:30:00');
  expect(toDateValue('2026-12-11T09:30', true).toString()).toBe('2026-12-11T09:30:00');
  expect(toDateValue('2026-12-11T09:30').toString()).toBe('2026-12-11');
});

test('a value comes back in the kind it went in, times included', () => {
  const at = new CalendarDateTime(2026, 12, 11, 9, 30);
  expect(fromDateValue(at, originOf('2026-01-01', 'datetime'))).toBe('2026-12-11T09:30:00');
  const utc = fromDateValue(at, originOf(undefined, 'datetime'));
  expect(DateTime.isDateTime(utc) && DateTime.formatIso(utc)).toBe('2026-12-11T09:30:00.000Z');
  const local = fromDateValue(new CalendarDate(2026, 12, 11), originOf(new Date(), 'iso'));
  expect(local).toEqual(new Date(2026, 11, 11));
});
