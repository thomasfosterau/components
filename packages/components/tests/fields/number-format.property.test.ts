import { assert, describe, it } from '@effect/vitest';
import * as Arbitrary from 'effect/Arbitrary';
import * as Schema from 'effect/Schema';
import { formatNumber, parseNumber } from '../../src/lib/fields/number-format.ts';

const locales = Schema.Literals(['de-DE', 'fr-FR', 'ar-EG', 'hi-IN']);
const thousandths = Arbitrary.schema(
  Schema.Int.check(Schema.isBetween({ minimum: -1_000_000_000, maximum: 1_000_000_000 })),
).pipe(Arbitrary.map((value) => value / 1000));

const propertyOptions = { arbitrary: { runs: 40, seed: 834, size: 12 } };

describe('locale number formatting properties', () => {
  it.prop(
    'parseNumber(formatNumber(n, locale), locale) round-trips n',
    { locale: locales, value: thousandths },
    ({ locale, value }) => {
      const parsed = parseNumber(formatNumber(value, locale), locale);
      assert.ok(parsed !== undefined && !Number.isNaN(parsed));
      assert.ok(
        Math.abs(parsed - value) <= 1e-9,
        `${locale}: ${value} became ${formatNumber(value, locale)} and parsed as ${parsed}`,
      );
    },
    propertyOptions,
  );
});
