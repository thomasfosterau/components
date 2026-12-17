import type { Channel, Datum } from '../../spec/index.ts';
import { line as d3Line } from 'd3-shape';
import { makeAccessor } from '../accessor.ts';
import type { PositionalScale } from '../scale.ts';
import type { DataRows, ResolvedScale } from '../types.ts';
import { positionOf } from './position.ts';
import { splitSeries } from './series.ts';
import type { LineGeometry, Series, SeriesPoint } from './types.ts';

/**
 * Builds line chart geometry: one series per colour category (one unsplit
 * series without a colour encoding), each with points and an SVG path. Rows
 * missing either position are skipped. Series splitting and colours need both
 * `color` and `colorScale`.
 */
export function buildLineGeometry(args: {
  readonly data: DataRows;
  readonly x: Channel;
  readonly y: Channel;
  readonly xScale: PositionalScale;
  readonly yScale: PositionalScale;
  readonly color?: Channel | undefined;
  readonly colorScale?: ResolvedScale | undefined;
}): LineGeometry {
  return {
    mark: 'line',
    series: buildSeries(args),
  };
}

/** Shared series-of-points construction for line and area marks. */
export function buildSeries(args: {
  readonly data: DataRows;
  readonly x: Channel;
  readonly y: Channel;
  readonly xScale: PositionalScale;
  readonly yScale: PositionalScale;
  readonly color?: Channel | undefined;
  readonly colorScale?: ResolvedScale | undefined;
  readonly pathOf?: ((points: ReadonlyArray<SeriesPoint>) => string) | undefined;
  /** A stacked row's pixel start and end on y, replacing its own y. */
  readonly span?: ((datum: Datum) => readonly [number, number] | undefined) | undefined;
}): Series[] {
  const xAccessor = makeAccessor(args.x);
  const yAccessor = makeAccessor(args.y);
  const pathOf = args.pathOf ?? linePathOf;

  return splitSeries(args.data, args.color, args.colorScale).map((group) => {
    const points: SeriesPoint[] = [];
    for (const datum of group.rows) {
      // Skip rows with missing or unmappable values on either positional channel.
      const px = positionOf(args.xScale, xAccessor(datum));
      if (px === undefined) continue;
      if (args.span !== undefined) {
        const stacked = args.span(datum);
        if (stacked !== undefined) points.push({ x: px, y: stacked[1], y0: stacked[0], datum });
        continue;
      }
      const py = positionOf(args.yScale, yAccessor(datum));
      if (py === undefined) continue;
      points.push({ x: px, y: py, datum });
    }
    return {
      key: group.key,
      color: group.color,
      points,
      path: points.length > 0 ? pathOf(points) : '',
    };
  });
}

function linePathOf(points: ReadonlyArray<SeriesPoint>): string {
  const generator = d3Line<SeriesPoint>()
    .x((point) => point.x)
    .y((point) => point.y);
  return generator([...points]) ?? '';
}
