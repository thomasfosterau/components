import type { Channel, SectorOptions } from '../../spec/index.ts';
import { arc as d3Arc } from 'd3-shape';
import { makeAccessor } from '../accessor.ts';
import type { Box, DataRows, ResolvedScale } from '../types.ts';
import { colorOfDatum } from './series.ts';
import type { SectorGeometry, SectorSlice } from './types.ts';

/**
 * Builds `sector` geometry (spec 1.2): a pie, or a donut when
 * `options.innerRadius` (a fraction of the radius) is above zero. Each row
 * with a positive `theta` value is a slice whose angle is its share of the
 * total, in data order, clockwise from 12 o'clock, as Swift Charts'
 * `SectorMark` and Vega-Lite's `arc` draw them. Rows with a missing, zero
 * or negative value draw nothing. The pie is centred in the plot and fills
 * its shorter side.
 */
export function buildSectorGeometry(args: {
  readonly data: DataRows;
  readonly plot: Box;
  readonly theta: Channel;
  readonly color?: Channel | undefined;
  readonly colorScale?: ResolvedScale | undefined;
  readonly options?: SectorOptions | undefined;
}): SectorGeometry {
  const valueOf = makeAccessor(args.theta);
  const keyOf = args.color === undefined ? undefined : makeAccessor(args.color);
  const radius = Math.max(0, Math.min(args.plot.width, args.plot.height) / 2);
  const innerRadius = radius * (args.options?.innerRadius ?? 0);
  const rows = args.data.flatMap((datum) => {
    const value = valueOf(datum);
    return typeof value === 'number' && value > 0 ? [{ datum, value }] : [];
  });
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const shape = d3Arc<{ startAngle: number; endAngle: number }>()
    .innerRadius(innerRadius)
    .outerRadius(radius);

  let angle = 0;
  const sectors: SectorSlice[] = rows.map(({ datum, value }) => {
    const startAngle = angle;
    angle += total > 0 ? (value / total) * 2 * Math.PI : 0;
    const endAngle = angle;
    const key = keyOf?.(datum);
    return {
      startAngle,
      endAngle,
      path: shape({ startAngle, endAngle }) ?? '',
      key: key === undefined || key === null ? null : String(key),
      color: colorOfDatum(datum, args.color, args.colorScale),
      datum,
    };
  });
  return {
    mark: 'sector',
    center: { x: args.plot.width / 2, y: args.plot.height / 2 },
    radius,
    innerRadius,
    sectors,
  };
}
