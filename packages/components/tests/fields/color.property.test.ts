import { assert, describe, it } from '@effect/vitest';
import * as Array from 'effect/Array';
import * as Arbitrary from 'effect/Arbitrary';
import * as Schema from 'effect/Schema';
import { formatColor, hsvToRgb, parseColor, rgbToHsv } from '../../src/lib/fields/color.ts';

const unit = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));
const byte = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 255 }));
const Rgba = Schema.Struct({ r: unit, g: unit, b: unit, alpha: unit });
const ByteRgba = Arbitrary.schema(Schema.Struct({ r: byte, g: byte, b: byte, alpha: byte })).pipe(
  Arbitrary.map((colour) => ({
    r: colour.r / 255,
    g: colour.g / 255,
    b: colour.b / 255,
    alpha: colour.alpha / 255,
  })),
);
const formats = Schema.Literals(['hex', 'rgb', 'hsl', 'oklch']);

const propertyOptions = { arbitrary: { runs: 40, seed: 834, size: 10 } };

describe('colour conversion properties', () => {
  it.prop(
    'hsvToRgb(rgbToHsv(colour)) round-trips within floating-point tolerance',
    [Rgba],
    ([colour]) => {
      const roundTripped = hsvToRgb(rgbToHsv(colour));
      Array.forEach(['r', 'g', 'b', 'alpha'] as const, (channel) => {
        assert.ok(
          Math.abs(roundTripped[channel] - colour[channel]) <= 1e-12,
          `${channel}: ${colour[channel]} became ${roundTripped[channel]}`,
        );
      });
    },
    propertyOptions,
  );

  it.prop(
    'parseColor(formatColor(colour)) preserves channels up to serialisation rounding',
    { colour: ByteRgba, format: formats, withAlpha: Schema.Boolean },
    ({ colour, format, withAlpha }) => {
      const parsed = parseColor(formatColor(colour, format, withAlpha));
      assert.ok(parsed !== undefined);
      if (parsed === undefined) return;
      const tolerance = { hex: 0, rgb: 0, hsl: 0.02, oklch: 0.001 }[format];
      Array.forEach(['r', 'g', 'b'] as const, (channel) => {
        assert.ok(
          Math.abs(parsed[channel] - colour[channel]) <= tolerance,
          `${format} ${channel}: ${colour[channel]} became ${parsed[channel]}`,
        );
      });
      const expectedAlpha = withAlpha ? colour.alpha : 1;
      const alphaTolerance = withAlpha && format !== 'hex' ? 0.005_000_001 : 0;
      assert.ok(Math.abs(parsed.alpha - expectedAlpha) <= alphaTolerance);
    },
    propertyOptions,
  );
});
