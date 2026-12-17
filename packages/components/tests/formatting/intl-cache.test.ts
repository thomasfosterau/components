import { describe, expect, test } from 'vite-plus/test';
import { dateTimeFormat, numberFormat } from '../../src/lib/formatting/intl-cache.ts';

describe('intl-cache', () => {
  test('shares one formatter per locale and options', () => {
    expect(numberFormat('en-AU', { style: 'percent' })).toBe(
      numberFormat('en-AU', { style: 'percent' }),
    );
    expect(numberFormat('en-AU')).not.toBe(numberFormat('de-DE'));
    expect(numberFormat('en-AU', { maximumFractionDigits: 0 })).not.toBe(
      numberFormat('en-AU', { maximumFractionDigits: 1 }),
    );
  });

  test('keys an Intl.Locale by its tag, not as an empty object', () => {
    const english = dateTimeFormat(new Intl.Locale('en-AU'), { month: 'long' });
    const german = dateTimeFormat(new Intl.Locale('de-DE'), { month: 'long' });
    expect(german).not.toBe(english);
    expect(german.resolvedOptions().locale).toBe('de-DE');
    expect(dateTimeFormat([new Intl.Locale('de-DE')], { month: 'long' })).toBe(
      dateTimeFormat(['de-DE'], { month: 'long' }),
    );
  });
});
