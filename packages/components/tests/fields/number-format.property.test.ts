import { it } from '@effect/vitest';
import * as Schema from 'effect/Schema';
import { describe, expect } from 'vite-plus/test';
import { formatNumber, parseNumber } from '../../src/lib/fields/number-format.ts';

const LOCALES = ['en-AU', 'de-DE', 'de-CH', 'fr-FR', 'es-ES', 'hi-IN', 'ar-EG', 'fa-IR', 'bn-BD'];
const Locale = Schema.Literals(LOCALES);
/** Hundredths across a wide range, so the default three fraction digits print them exactly. */
const Cents = Schema.Int.check(Schema.isBetween({ minimum: -1e11, maximum: 1e11 }));

describe('parseNumber ∘ formatNumber', () => {
  it.prop(
    'reads back every number it writes, in every locale',
    [Cents, Locale],
    ([cents, locale]) => {
      const value = cents / 100;
      expect(parseNumber(formatNumber(value, locale), locale)).toBe(value);
    },
  );

  it.prop('reads back percentages', [Cents, Locale], ([cents, locale]) => {
    const value = cents / 10_000;
    const options = { style: 'percent', maximumFractionDigits: 2 } as const;
    const parsed = parseNumber(formatNumber(value, locale, options), locale, options) ?? Number.NaN;
    // Dividing by 100 can be off in the last bit, so compare relative to the value's size.
    expect(Math.abs(parsed - value)).toBeLessThanOrEqual(1e-12 * Math.max(1, Math.abs(value)));
  });
});
