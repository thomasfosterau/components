import { assert, describe, it } from '@effect/vitest';
import * as Arbitrary from 'effect/Arbitrary';
import * as Schema from 'effect/Schema';
import { snap } from '../../src/lib/fields/slider-core.ts';

const integer = Schema.Int.check(Schema.isBetween({ minimum: -10_000, maximum: 10_000 }));
const valueInteger = Schema.Int.check(Schema.isBetween({ minimum: -20_000, maximum: 20_000 }));
const positiveInteger = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 1_000 }));

const RawInput = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal('steps'),
    min: integer,
    max: integer,
    step: positiveInteger,
    value: valueInteger,
  }),
  Schema.Struct({
    kind: Schema.Literal('points'),
    min: integer,
    max: integer,
    points: Schema.NonEmptyArray(integer),
    value: valueInteger,
  }),
]);

const input = Arbitrary.schema(RawInput).pipe(
  Arbitrary.map((raw) => {
    const lower = Math.min(raw.min, raw.max);
    const upper = Math.max(raw.min, raw.max);
    if (raw.kind === 'steps') {
      return {
        scale: { min: lower / 100, max: upper / 100, step: raw.step / 100 },
        value: raw.value / 100,
      };
    }
    const width = upper - lower + 1;
    return {
      scale: {
        min: lower / 100,
        max: upper / 100,
        step: raw.points.map((point) => (lower + (Math.abs(point) % width)) / 100),
      },
      value: raw.value / 100,
    };
  }),
);

const propertyOptions = { arbitrary: { runs: 60, seed: 834, size: 12 } };

describe('snap properties', () => {
  it.prop(
    'is idempotent and stays within the scale bounds',
    [input],
    ([{ scale, value }]) => {
      const snapped = snap(value, scale);
      assert.ok(snapped >= scale.min && snapped <= scale.max);
      assert.strictEqual(snap(snapped, scale), snapped);
    },
    propertyOptions,
  );
});
