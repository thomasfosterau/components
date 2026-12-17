import type { Channel, Datum } from '../../spec/index.ts';
import { makeAccessor } from '../accessor.ts';
import type { PositionalScale } from '../scale.ts';
import type { Box, DataRows, ResolvedScale } from '../types.ts';
import { positionOf } from './position.ts';
import { colorOfDatum } from './series.ts';
import type { RuleGeometry, RuleLine } from './types.ts';

/** A reader of a channel's pixel position, or undefined without the channel or its scale. */
function at(channel: Channel | undefined, scale: PositionalScale | undefined): Position {
  if (channel === undefined || scale === undefined) return undefined;
  const read = makeAccessor(channel);
  return (datum) => positionOf(scale, read(datum));
}

/**
 * Builds `rule` geometry (spec 1.2). With `x` alone, each row draws a
 * vertical line across the whole plot height; with `y` alone, a horizontal
 * line across its width. With `x` to `x2` at `y`, or `y` to `y2` at `x`,
 * a segment. Rows with a missing position draw nothing.
 */
export function buildRuleGeometry(args: {
  readonly data: DataRows;
  readonly plot: Box;
  readonly x?: Channel | undefined;
  readonly y?: Channel | undefined;
  readonly x2?: Channel | undefined;
  readonly y2?: Channel | undefined;
  readonly xScale?: PositionalScale | undefined;
  readonly yScale?: PositionalScale | undefined;
  readonly color?: Channel | undefined;
  readonly colorScale?: ResolvedScale | undefined;
}): RuleGeometry {
  const endsOf = ruleEnds(
    at(args.x, args.xScale),
    at(args.y, args.yScale),
    at(args.x2, args.xScale),
    at(args.y2, args.yScale),
    args.plot,
  );
  const rules: RuleLine[] = [];
  for (const datum of args.data) {
    const ends = endsOf(datum);
    if (ends === undefined) continue;
    const [x1, y1, x2, y2] = ends;
    rules.push({ x1, y1, x2, y2, color: colorOfDatum(datum, args.color, args.colorScale), datum });
  }
  return { mark: 'rule', rules };
}

type Position = ((datum: Datum) => number | undefined) | undefined;
type Ends = readonly [number, number, number, number];

/** How a rule's ends are found: across the plot for a lone `x` or `y`, else a segment. */
function ruleEnds(
  xOf: Position,
  yOf: Position,
  x2Of: Position,
  y2Of: Position,
  plot: Box,
): (datum: Datum) => Ends | undefined {
  if (xOf !== undefined && yOf === undefined)
    return (datum) => across(xOf(datum), (x) => [x, 0, x, plot.height]);
  if (yOf !== undefined && xOf === undefined)
    return (datum) => across(yOf(datum), (y) => [0, y, plot.width, y]);
  return (datum) => segment(xOf?.(datum), yOf?.(datum), x2Of?.(datum), y2Of?.(datum));
}

function across(value: number | undefined, ends: (value: number) => Ends): Ends | undefined {
  return value === undefined ? undefined : ends(value);
}

/** A segment from `x` to `x2` at `y`, or from `y` to `y2` at `x`. */
function segment(
  x: number | undefined,
  y: number | undefined,
  x2: number | undefined,
  y2: number | undefined,
): Ends | undefined {
  if (x === undefined || y === undefined) return undefined;
  if (x2 !== undefined) return [x, y, x2, y];
  if (y2 !== undefined) return [x, y, x, y2];
  return undefined;
}
