import { it } from '@effect/vitest';
import * as Schema from 'effect/Schema';
import { describe, expect } from 'vite-plus/test';
import {
  type ColorFormat,
  formatColor,
  hsvToRgb,
  parseColor,
  type Rgba,
  rgbToHsv,
} from '../../src/lib/fields/color.ts';

const Byte = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 255 }));
const Unit = Schema.Number.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

const rgba = (r: number, g: number, b: number, alpha = 1): Rgba => ({
  r: r / 255,
  g: g / 255,
  b: b / 255,
  alpha,
});
const bytes = (colour: Rgba | undefined): readonly number[] =>
  colour === undefined ? [] : [colour.r, colour.g, colour.b].map((n) => Math.round(n * 255));

describe('colour conversions', () => {
  it.prop('hex and rgb() read back the same 8-bit colour', [Byte, Byte, Byte], ([r, g, b]) => {
    for (const format of ['hex', 'rgb'] as const) {
      expect(bytes(parseColor(formatColor(rgba(r, g, b), format)))).toEqual([r, g, b]);
    }
  });

  it.prop(
    'hsl() and oklch() read back within one step per channel',
    [Byte, Byte, Byte, Schema.Literals(['hsl', 'oklch'])],
    ([r, g, b, format]: readonly [number, number, number, ColorFormat]) => {
      const back = bytes(parseColor(formatColor(rgba(r, g, b), format)));
      [r, g, b].forEach((channel, i) =>
        expect(Math.abs((back[i] ?? Infinity) - channel)).toBeLessThanOrEqual(1),
      );
    },
  );

  it.prop('alpha survives hex and the slash form', [Byte, Byte, Byte, Byte], ([r, g, b, a]) => {
    const colour = rgba(r, g, b, a / 255);
    expect(Math.round((parseColor(formatColor(colour, 'hex', true))?.alpha ?? -1) * 255)).toBe(a);
    expect(parseColor(formatColor(colour, 'rgb', true))?.alpha).toBeCloseTo(colour.alpha, 2);
  });

  it.prop('hsvToRgb inverts rgbToHsv', [Unit, Unit, Unit, Unit], ([r, g, b, alpha]) => {
    const back = hsvToRgb(rgbToHsv({ r, g, b, alpha }));
    expect(back.r).toBeCloseTo(r, 9);
    expect(back.g).toBeCloseTo(g, 9);
    expect(back.b).toBeCloseTo(b, 9);
    expect(back.alpha).toBe(alpha);
  });
});
