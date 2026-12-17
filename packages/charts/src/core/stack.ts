import type { Channel, ChartSpec, Datum } from '../spec/index.ts';
import { makeAccessor, type FieldValue } from './accessor.ts';
import type { DataRows, ResolvedScale } from './types.ts';

/** Where one datum sits in its stack: from `start` to `end` on the measure axis. */
export interface StackSpan {
  readonly start: number;
  readonly end: number;
}

/** A stacked layout: the measure axis and each datum's span on it. */
export interface Stacking {
  readonly axis: 'x' | 'y';
  readonly spans: ReadonlyMap<Datum, StackSpan>;
}

/**
 * The axis a spec stacks on, as Vega-Lite's default `stack: "zero"` and Swift
 * Charts' `.standard` stacking do: a `bar` or `area` with a `color` channel
 * stacks its quantitative measure. Bars stack on whichever axis is the only
 * quantitative one; areas stack on y. Range bars (`x2` / `y2`) never stack.
 */
export function stackAxisOf(spec: ChartSpec): 'x' | 'y' | undefined {
  const { x, y, x2, y2, color } = spec.encoding;
  if (color === undefined || x === undefined || y === undefined) return undefined;
  if (x2 !== undefined || y2 !== undefined) return undefined;
  if (spec.mark === 'area') return y.type === 'quantitative' ? 'y' : undefined;
  if (spec.mark !== 'bar') return undefined;
  if (y.type === 'quantitative' && x.type !== 'quantitative') return 'y';
  if (x.type === 'quantitative' && y.type !== 'quantitative') return 'x';
  return undefined;
}

/**
 * Stacks the measure of rows that share a position, from zero: positive
 * values upward and negative values downward, in colour-domain order, with
 * rows of the same colour in input order. Rows with a missing measure or
 * position take no span.
 */
export function stackRows(args: {
  readonly data: DataRows;
  readonly axis: 'x' | 'y';
  readonly measure: Channel;
  readonly position: Channel;
  readonly color: Channel;
  readonly colorScale: ResolvedScale | undefined;
}): Stacking {
  const measureOf = makeAccessor(args.measure);
  const positionOf = makeAccessor(args.position);
  const colorOf = makeAccessor(args.color);
  const rank = new Map(
    (args.colorScale?.domain ?? []).map((category, index) => [String(category), index]),
  );
  const order = (datum: Datum): number => rank.get(keyOf(colorOf(datum))) ?? rank.size;

  const sorted = args.data
    .map((datum, index) => ({ datum, index }))
    .toSorted((a, b) => order(a.datum) - order(b.datum) || a.index - b.index);

  const tops = new Map<string, { above: number; below: number }>();
  const spans = new Map<Datum, StackSpan>();
  for (const { datum } of sorted) {
    const value = measureOf(datum);
    const position = positionOf(datum);
    if (typeof value !== 'number' || position === null) continue;
    const key = keyOf(position);
    const top = tops.get(key) ?? { above: 0, below: 0 };
    if (value >= 0) {
      spans.set(datum, { start: top.above, end: top.above + value });
      top.above += value;
    } else {
      spans.set(datum, { start: top.below, end: top.below + value });
      top.below += value;
    }
    tops.set(key, top);
  }
  return { axis: args.axis, spans };
}

/** Every span's start and end, for the measure scale's domain. */
export function stackExtent(stacking: Stacking): number[] {
  return [...stacking.spans.values()].flatMap((span) => [span.start, span.end]);
}

function keyOf(value: FieldValue): string {
  return value instanceof Date ? String(value.getTime()) : String(value);
}
