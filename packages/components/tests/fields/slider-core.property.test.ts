import { it } from '@effect/vitest';
import * as Schema from 'effect/Schema';
import { describe, expect } from 'vite-plus/test';
import { snap } from '../../src/lib/fields/slider-core.ts';

/** Steps that print in plain and in exponent notation, where decimal arithmetic drifts. */
const Step = Schema.Literals([1, 5, 0.1, 0.25, 0.01, 0.001, 1e-7, 2.5e-8]);
const Count = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 1000 }));
const Offset = Schema.Int.check(Schema.isBetween({ minimum: -1000, maximum: 1000 }));
const Fraction = Schema.Number.check(Schema.isBetween({ minimum: -0.5, maximum: 1.5 }));

describe('snap', () => {
  it.prop(
    'lands on the grid, within the bounds, and stays put when snapped again',
    [Step, Offset, Count, Fraction],
    ([step, offset, count, fraction]) => {
      const min = offset * step;
      const max = min + count * step;
      const scale = { min, max, step };
      const snapped = snap(min + fraction * (max - min), scale);
      expect(snapped).toBeGreaterThanOrEqual(min);
      expect(snapped).toBeLessThanOrEqual(max);
      const index = (snapped - min) / step;
      expect(Math.abs(index - Math.round(index))).toBeLessThan(1e-6);
      expect(snap(snapped, scale)).toBe(snapped);
    },
  );
});
