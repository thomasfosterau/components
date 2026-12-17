import type { Channel, Datum, Encoding, StackOffset } from '../spec/index.ts';

/** What stacking reads of a spec: its mark and encoding. */
type Stackable = { readonly mark: string; readonly encoding: Encoding };
import { makeAccessor, type FieldValue } from './accessor.ts';
import type { DataRows, ResolvedScale } from './types.ts';

/** Where one datum sits in its stack: from `start` to `end` on the measure axis. */
export interface StackSpan {
  readonly start: number;
  readonly end: number;
}

/** A stacked layout: the measure axis, its offset, and each datum's span on it. */
export interface Stacking {
  readonly axis: 'x' | 'y';
  readonly offset: Exclude<StackOffset, 'none'>;
  readonly spans: ReadonlyMap<Datum, StackSpan>;
}

/** The axis a `bar` or `area` could stack its measure on: the only quantitative one of a bar, y of an area. */
function measureAxisOf(spec: Stackable): 'x' | 'y' | undefined {
  const { x, y, x2, y2 } = spec.encoding;
  if (x === undefined || y === undefined) return undefined;
  if (x2 !== undefined || y2 !== undefined) return undefined;
  if (spec.mark === 'area') return y.type === 'quantitative' ? 'y' : undefined;
  if (spec.mark !== 'bar') return undefined;
  if (y.type === 'quantitative' && x.type !== 'quantitative') return 'y';
  if (x.type === 'quantitative' && y.type !== 'quantitative') return 'x';
  return undefined;
}

/**
 * How a spec stacks: its measure axis and offset, or undefined when it
 * does not stack. By default, as Vega-Lite's `stack: "zero"` and Swift
 * Charts' `.standard` do, a `bar` or `area` with a `color` channel stacks
 * its quantitative measure from zero. The measure channel's `stack` (spec
 * 1.2) chooses the offset, stacks without a `color` channel too, and
 * `"none"` turns stacking off. Range bars (`x2` / `y2`) never stack.
 */
export function stackOf(
  spec: Stackable,
): { readonly axis: 'x' | 'y'; readonly offset: Exclude<StackOffset, 'none'> } | undefined {
  const axis = measureAxisOf(spec);
  if (axis === undefined) return undefined;
  const offset =
    spec.encoding[axis]?.stack ?? (spec.encoding.color === undefined ? undefined : 'zero');
  return offset === undefined || offset === 'none' ? undefined : { axis, offset };
}

/**
 * Stacks the measure of rows that share a position: positive values upward
 * and negative values downward, in colour-domain order, with rows of the
 * same colour (or, without a colour channel, all rows) in input order. Rows
 * with a missing measure or position take no span. The offset places each
 * stack: `zero` from zero (the default), `normalize` as fractions of the
 * stack's total magnitude (0 to 1), `center` centred on zero (a streamgraph).
 */
export function stackRows(args: {
  readonly data: DataRows;
  readonly axis: 'x' | 'y';
  readonly measure: Channel;
  readonly position: Channel;
  readonly color: Channel | undefined;
  readonly colorScale: ResolvedScale | undefined;
  readonly offset?: Exclude<StackOffset, 'none'> | undefined;
}): Stacking {
  const measureOf = makeAccessor(args.measure);
  const positionOf = makeAccessor(args.position);
  const colorOf = args.color === undefined ? undefined : makeAccessor(args.color);
  const rank = new Map(
    (args.colorScale?.domain ?? []).map((category, index) => [String(category), index]),
  );
  const order = (datum: Datum): number =>
    colorOf === undefined ? 0 : (rank.get(keyOf(colorOf(datum))) ?? rank.size);

  const sorted = args.data
    .map((datum, index) => ({ datum, index }))
    .toSorted((a, b) => order(a.datum) - order(b.datum) || a.index - b.index);

  const tops = new Map<string, { above: number; below: number }>();
  const placed: Array<{ readonly datum: Datum; readonly key: string; readonly span: StackSpan }> =
    [];
  for (const { datum } of sorted) {
    const value = measureOf(datum);
    const position = positionOf(datum);
    if (typeof value !== 'number' || position === null) continue;
    const key = keyOf(position);
    const top = tops.get(key) ?? { above: 0, below: 0 };
    if (value >= 0) {
      placed.push({ datum, key, span: { start: top.above, end: top.above + value } });
      top.above += value;
    } else {
      placed.push({ datum, key, span: { start: top.below, end: top.below + value } });
      top.below += value;
    }
    tops.set(key, top);
  }
  const offset = args.offset ?? 'zero';
  const spans = new Map<Datum, StackSpan>(
    placed.map(({ datum, key, span }) => {
      const top = tops.get(key) ?? { above: 0, below: 0 };
      return [datum, offsetSpan(span, top, offset)];
    }),
  );
  return { axis: args.axis, offset, spans };
}

/** A span from zero moved by its stack's offset; `top` is the stack's positive and negative totals. */
function offsetSpan(
  span: StackSpan,
  top: { readonly above: number; readonly below: number },
  offset: Exclude<StackOffset, 'none'>,
): StackSpan {
  switch (offset) {
    case 'zero':
      return span;
    case 'normalize': {
      const total = top.above - top.below;
      if (total === 0) return { start: 0, end: 0 };
      return { start: (span.start - top.below) / total, end: (span.end - top.below) / total };
    }
    case 'center': {
      const shift = -(top.above + top.below) / 2;
      return { start: span.start + shift, end: span.end + shift };
    }
  }
}

/** Every span's start and end, for the measure scale's domain. */
export function stackExtent(stacking: Stacking): number[] {
  return [...stacking.spans.values()].flatMap((span) => [span.start, span.end]);
}

function keyOf(value: FieldValue): string {
  return value instanceof Date ? String(value.getTime()) : String(value);
}
