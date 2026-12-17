import { isInlineData, type Channel, type ChartSpec } from '../spec/index.ts';
import { buildAreaGeometry } from './geometry/area.ts';
import { buildBarGeometry } from './geometry/bar.ts';
import { buildLineGeometry } from './geometry/line.ts';
import { buildPointGeometry } from './geometry/point.ts';
import { buildTreeGeometry } from './geometry/tree.ts';
import type { Geometry } from './geometry/types.ts';
import { computeDimensions } from './layout.ts';
import {
  resolveColorScale,
  resolvePositionalScale,
  resolveSizeScale,
  type PositionalScale,
} from './scale.ts';
import { stackAxisOf, stackExtent, stackRows, type Stacking } from './stack.ts';
import { computeTicks } from './ticks.ts';
import type {
  Box,
  ChartContext,
  ChartScales,
  ChartTicks,
  ComputeContextOptions,
  DataRows,
  ResolvedScale,
} from './types.ts';

/**
 * The Layer 2 entry point: turns (spec, measured box, resolved data) into
 * everything an interpreter needs to draw — dimensions, scales, geometry,
 * and ticks.
 *
 * Pure and synchronous: no DOM, no reactivity, no rendering, no data
 * fetching. When the spec's data is a reference (`data.ref`), the host must
 * resolve it and pass the rows; this function never fetches.
 *
 * `x` maps onto `[0, plot.width]`. A continuous y (`quantitative`,
 * `temporal`) maps onto `[plot.height, 0]`, so larger values sit higher; a
 * categorical y (`nominal`, `ordinal`) maps onto `[0, plot.height]`, so the
 * first category is the top band or point, as in Vega-Lite.
 * Without both `x` and `y` encodings the geometry is empty. Geometry is in
 * plot coordinates: translate by `dimensions.margins.left` / `.top` to place
 * it in the outer box. `data`, when passed, replaces the spec's inline values.
 *
 * @param spec - A parsed portable chart spec.
 * @param box - The measured outer pixel box available to the chart.
 * @param data - Resolved data rows. Optional when the spec carries inline values.
 * @param options - Layout options (margins).
 *
 * @throws {Error} when no data rows are available (spec has a ref and no rows were passed).
 * @throws {TypeError} when a datum value contradicts its channel's declared type.
 */
export function computeContext(
  spec: ChartSpec,
  box: Box,
  data?: DataRows,
  options?: ComputeContextOptions,
): ChartContext {
  const rows = resolveRows(spec, data);
  const dimensions = computeDimensions(box, options?.margins);

  // Positional scales: x → [0, plot width]. A continuous y (quantitative,
  // temporal) → [plot height, 0], inverted so larger values sit higher on
  // screen; a categorical y (nominal, ordinal) → [0, plot height], so the
  // first category is the top band, as in Vega-Lite.
  const colorScale = spec.encoding.color ? resolveColorScale(spec.encoding.color, rows) : undefined;
  const stacking = stackingOf(spec, rows, colorScale);
  const extentOf = (axis: 'x' | 'y'): number[] | undefined =>
    stacking?.axis === axis ? stackExtent(stacking) : undefined;

  const xPositional = spec.encoding.x
    ? resolvePositionalScale(
        spec.encoding.x,
        spec.mark,
        [0, dimensions.plot.width],
        rows,
        spec.scales?.x,
        spec.encoding.x2,
        extentOf('x'),
      )
    : undefined;
  const yPositional = spec.encoding.y
    ? resolvePositionalScale(
        spec.encoding.y,
        spec.mark,
        yPixelRange(spec.encoding.y, dimensions.plot.height),
        rows,
        spec.scales?.y,
        spec.encoding.y2,
        extentOf('y'),
      )
    : undefined;
  const sizeScale = spec.encoding.size ? resolveSizeScale(spec.encoding.size, rows) : undefined;

  return {
    dimensions,
    scales: buildScales(xPositional, yPositional, colorScale, sizeScale),
    geometry:
      spec.mark === 'tree'
        ? buildTreeMark(spec, rows, dimensions.plot, colorScale)
        : buildGeometry(spec, rows, xPositional, yPositional, colorScale, sizeScale, stacking),
    ticks: buildTicks(xPositional, yPositional),
  };
}

/** How a stacked `bar` or `area` stacks its rows, or undefined when it doesn't stack. */
function stackingOf(
  spec: ChartSpec,
  rows: DataRows,
  colorScale: ResolvedScale | undefined,
): Stacking | undefined {
  const axis = stackAxisOf(spec);
  const { x, y, color } = spec.encoding;
  if (axis === undefined || x === undefined || y === undefined || color === undefined)
    return undefined;
  return stackRows({
    data: rows,
    axis,
    measure: axis === 'y' ? y : x,
    position: axis === 'y' ? x : y,
    color,
    colorScale,
  });
}

/** The y pixel range: top-down for categories, bottom-up for continuous values. */
function yPixelRange(channel: Channel, height: number): readonly [number, number] {
  return channel.type === 'nominal' || channel.type === 'ordinal' ? [0, height] : [height, 0];
}

function resolveRows(spec: ChartSpec, data?: DataRows): DataRows {
  if (data) return data;
  if (isInlineData(spec.data)) return spec.data.values;
  throw new Error(
    `Chart data is a ${spec.data.ref.kind} reference ("${spec.data.ref.id}"); the host must resolve it and pass rows to computeContext`,
  );
}

function buildScales(
  x: PositionalScale | undefined,
  y: PositionalScale | undefined,
  color: ResolvedScale | undefined,
  size: ResolvedScale | undefined,
): ChartScales {
  return {
    ...(x ? { x: x.resolved } : {}),
    ...(y ? { y: y.resolved } : {}),
    ...(color ? { color } : {}),
    ...(size ? { size } : {}),
  };
}

function buildTicks(x: PositionalScale | undefined, y: PositionalScale | undefined): ChartTicks {
  return {
    ...(x ? { x: computeTicks(x) } : {}),
    ...(y ? { y: computeTicks(y) } : {}),
  };
}

/** A `tree` mark's geometry; `parseSpec` has guaranteed its `id` and `parent` channels. */
function buildTreeMark(
  spec: ChartSpec,
  rows: DataRows,
  plot: ChartContext['dimensions']['plot'],
  colorScale: ResolvedScale | undefined,
): Geometry {
  const { id, parent, label, color } = spec.encoding;
  if (id === undefined || parent === undefined)
    return { mark: 'tree', nodes: [], links: [], outline: [] };
  return buildTreeGeometry({
    data: rows,
    plot,
    id,
    parent,
    label,
    color,
    colorScale,
    options: spec.tree,
  });
}

function buildGeometry(
  spec: ChartSpec,
  rows: DataRows,
  xScale: PositionalScale | undefined,
  yScale: PositionalScale | undefined,
  colorScale: ResolvedScale | undefined,
  sizeScale: ResolvedScale | undefined,
  stacking: Stacking | undefined,
): Geometry {
  // Both positional encodings are required to produce geometry; without them
  // the chart renders as an empty plot (see the capability matrix).
  if (!spec.encoding.x || !spec.encoding.y || !xScale || !yScale) {
    return emptyGeometry(spec.mark);
  }

  const args = {
    data: rows,
    x: spec.encoding.x,
    y: spec.encoding.y,
    xScale,
    yScale,
    color: spec.encoding.color,
    colorScale,
  };

  switch (spec.mark) {
    case 'line':
      return buildLineGeometry(args);
    case 'area':
      return buildAreaGeometry({ ...args, stacking });
    case 'bar':
      return buildBarGeometry({ ...args, x2: spec.encoding.x2, y2: spec.encoding.y2, stacking });
    case 'point':
      return buildPointGeometry({ ...args, size: spec.encoding.size, sizeScale });
    case 'tree':
      return emptyGeometry('tree');
  }
}

function emptyGeometry(mark: ChartSpec['mark']): Geometry {
  switch (mark) {
    case 'line':
      return { mark: 'line', series: [] };
    case 'area':
      return { mark: 'area', series: [] };
    case 'bar':
      return { mark: 'bar', bars: [] };
    case 'point':
      return { mark: 'point', points: [] };
    case 'tree':
      return { mark: 'tree', nodes: [], links: [], outline: [] };
  }
}
