import type { Channel, Datum } from '../../spec/index.ts';
import { makeAccessor } from '../accessor.ts';
import type { PositionalScale } from '../scale.ts';
import type { DataRows, ResolvedScale } from '../types.ts';
import { positionOf } from './position.ts';
import { colorOfDatum } from './series.ts';
import type { BarRect, RectGeometry } from './types.ts';

/**
 * Builds `rect` geometry (spec 1.2). On each axis a rect fills its
 * category's band when the axis is categorical (a heatmap cell), or spans
 * the start channel to the range end (`x` to `x2`, `y` to `y2`) when it is
 * continuous. An end before its start is normalised. Rows with a missing
 * position draw nothing.
 */
export function buildRectGeometry(args: {
  readonly data: DataRows;
  readonly x: Channel;
  readonly y: Channel;
  readonly x2?: Channel | undefined;
  readonly y2?: Channel | undefined;
  readonly xScale: PositionalScale;
  readonly yScale: PositionalScale;
  readonly color?: Channel | undefined;
  readonly colorScale?: ResolvedScale | undefined;
}): RectGeometry {
  const xSpan = spanOf(args.x, args.x2, args.xScale);
  const ySpan = spanOf(args.y, args.y2, args.yScale);
  const rects: BarRect[] = [];
  for (const datum of args.data) {
    const horizontal = xSpan(datum);
    const vertical = ySpan(datum);
    if (horizontal === undefined || vertical === undefined) continue;
    rects.push({
      x: horizontal[0],
      y: vertical[0],
      width: horizontal[1] - horizontal[0],
      height: vertical[1] - vertical[0],
      color: colorOfDatum(datum, args.color, args.colorScale),
      datum,
    });
  }
  return { mark: 'rect', rects };
}

/** A row's low and high pixel on one axis: its band, or its start to its end. */
function spanOf(
  start: Channel,
  end: Channel | undefined,
  scale: PositionalScale,
): (datum: Datum) => readonly [number, number] | undefined {
  const readStart = makeAccessor(start);
  if (scale.kind === 'band') {
    const half = scale.d3.bandwidth() / 2;
    return (datum) => {
      const centre = positionOf(scale, readStart(datum));
      return centre === undefined ? undefined : [centre - half, centre + half];
    };
  }
  const readEnd = end === undefined ? undefined : makeAccessor(end);
  return (datum) => {
    const from = positionOf(scale, readStart(datum));
    const to = readEnd === undefined ? from : positionOf(scale, readEnd(datum));
    if (from === undefined || to === undefined) return undefined;
    return [Math.min(from, to), Math.max(from, to)];
  };
}
