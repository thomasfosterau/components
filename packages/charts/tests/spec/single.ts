import { isLayerSpec, parseSpec, type ChartSpec } from '../../src/spec/index.ts';

/** `parseSpec` for a single-mark spec: fails the test on a layered document. */
export function parseChartSpec(input: unknown): ChartSpec {
  const doc = parseSpec(input);
  if (isLayerSpec(doc)) throw new Error('expected a single-mark spec, got a layered one');
  return doc;
}
