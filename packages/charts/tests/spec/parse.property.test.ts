import { it } from '@effect/vitest';
import * as Schema from 'effect/Schema';
import { describe, expect } from 'vite-plus/test';
import { ChartSpec } from '../../src/spec/internal/spec.ts';
import { encodeSpec, parseSpec, validateSpec } from '../../src/spec/index.ts';

/**
 * Specs the schema generates, narrowed to the ones the cross-field rules
 * accept (a `tree` mark needs `1.1` and its channels, ranges need `bar`, …).
 */
const ValidSpec = ChartSpec.check(Schema.makeFilter((spec) => validateSpec(encodeSpec(spec)).ok));

describe('the spec codec', () => {
  it.prop('parseSpec ∘ encodeSpec is the identity on valid specs', [ValidSpec], ([spec]) => {
    expect(parseSpec(encodeSpec(spec))).toEqual(spec);
  });

  it.prop('an encoded spec survives a trip through JSON', [ValidSpec], ([spec]) => {
    // JSON writes -0 as 0, so compare the JSON text rather than the values.
    const json = JSON.stringify(encodeSpec(spec));
    expect(JSON.stringify(encodeSpec(parseSpec(JSON.parse(json))))).toBe(json);
  });
});
