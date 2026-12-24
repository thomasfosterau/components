import { DateValue, isError, type CellValue } from './value.ts';

export interface Formatters {
  readonly number: Intl.NumberFormat;
  readonly date: Intl.DateTimeFormat;
}

export const formatters = (locales: Intl.LocalesArgument): Formatters => ({
  number: new Intl.NumberFormat(locales, { maximumFractionDigits: 10, useGrouping: false }),
  date: new Intl.DateTimeFormat(locales, { dateStyle: 'medium', timeZone: 'UTC' }),
});

/** A value as its cell shows it. */
export function displayValue(value: CellValue, { number, date }: Formatters): string {
  if (value === null) {
    return '';
  }
  if (isError(value)) {
    return value.code;
  }
  if (value instanceof DateValue) {
    return date.format(value.toDate());
  }
  if (typeof value === 'number') {
    return number.format(value);
  }
  return typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : value;
}

/** Numbers and dates align to the end of their cell, as spreadsheets do. */
export const isNumeric = (value: CellValue): boolean =>
  typeof value === 'number' || value instanceof DateValue;

/**
 * `aria-description` as a spread: the attribute is too new for Svelte's
 * element types, though every current browser maps it.
 */
export const describe = (text: string | undefined): Record<string, string> =>
  text === undefined ? {} : { 'aria-description': text };
