import type { Channel, Datum } from '../../spec/index.ts';
import { area as d3Area } from 'd3-shape';
import type { PositionalScale } from '../scale.ts';
import type { Stacking } from '../stack.ts';
import type { DataRows, ResolvedScale } from '../types.ts';
import { buildSeries } from './line.ts';
import { baselineOf, positionOf } from './position.ts';
import type { AreaGeometry, SeriesPoint } from './types.ts';

/**
 * Builds area chart geometry: like a line, but each series path is closed
 * down to the zero baseline (or the bottom of the plot when zero is not in
 * the y domain). With `stacking`, each series sits on the ones before it:
 * a point's `y` is its stacked end and `y0` its stacked start.
 */
export function buildAreaGeometry(args: {
  readonly data: DataRows;
  readonly x: Channel;
  readonly y: Channel;
  readonly xScale: PositionalScale;
  readonly yScale: PositionalScale;
  readonly color?: Channel | undefined;
  readonly colorScale?: ResolvedScale | undefined;
  readonly stacking?: Stacking | undefined;
}): AreaGeometry {
  const baseline = baselineOf(args.yScale);
  const { stacking } = args;
  const span =
    stacking === undefined
      ? undefined
      : (datum: Datum): readonly [number, number] | undefined => {
          const stacked = stacking.spans.get(datum);
          if (stacked === undefined) return undefined;
          const start = positionOf(args.yScale, stacked.start);
          const end = positionOf(args.yScale, stacked.end);
          return start === undefined || end === undefined ? undefined : [start, end];
        };

  return {
    mark: 'area',
    series: buildSeries({
      ...args,
      span,
      pathOf: (points) => areaPathOf(points, baseline),
    }),
  };
}

function areaPathOf(points: ReadonlyArray<SeriesPoint>, baseline: number): string {
  const generator = d3Area<SeriesPoint>()
    .x((point) => point.x)
    .y1((point) => point.y)
    .y0((point) => point.y0 ?? baseline);
  return generator([...points]) ?? '';
}
