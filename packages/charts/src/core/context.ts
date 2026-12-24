import * as Match from 'effect/Match';
import {
  isInlineData,
  isLayerSpec,
  layerAsSpec,
  seriesChartExtension,
  type Channel,
  type ChartDocument,
  type ChartSpec,
  type Data,
  type ScaleHint,
} from '../spec/index.ts';
import { buildAreaGeometry } from './geometry/area.ts';
import { buildBarGeometry } from './geometry/bar.ts';
import { buildLineGeometry } from './geometry/line.ts';
import { buildPointGeometry } from './geometry/point.ts';
import { buildRectGeometry } from './geometry/rect.ts';
import { buildRuleGeometry } from './geometry/rule.ts';
import { buildSectorGeometry } from './geometry/sector.ts';
import { buildTreeGeometry } from './geometry/tree.ts';
import type { Geometry } from './geometry/types.ts';
import { computeDimensions } from './layout.ts';
import {
  resolveSharedColorScale,
  resolveSharedPositionalScale,
  resolveSizeScale,
  type PositionalScale,
  type ScaleSource,
} from './scale.ts';
import { stackExtent, stackOf, stackRows, type Stacking } from './stack.ts';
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

/** One mark of a chart, with its rows: the whole spec, or one layer of a layered one. */
interface Unit {
  readonly spec: ChartSpec;
  readonly rows: DataRows;
}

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
 * Without both `x` and `y` encodings the geometry is empty (a `rule` needs
 * one of them; `tree` and `sector` lay themselves out). Geometry is in
 * plot coordinates: translate by `dimensions.margins.left` / `.top` to place
 * it in the outer box. `data`, when passed, replaces the spec's inline values.
 *
 * A layered document (spec 1.2) draws each layer in order over shared x, y
 * and colour scales: `layers` holds one geometry per layer, and `geometry`
 * is the first. A layer with its own `data` uses its own inline rows;
 * `data` replaces the document's.
 *
 * @param spec - A parsed portable chart document.
 * @param box - The measured outer pixel box available to the chart.
 * @param data - Resolved data rows. Optional when the spec carries inline values.
 * @param options - Layout options (margins).
 *
 * @throws {Error} when no data rows are available (spec has a ref and no rows were passed).
 * @throws {TypeError} when a datum value contradicts its channel's declared type.
 */
export function computeContext(
  spec: ChartDocument,
  box: Box,
  data?: DataRows,
  options?: ComputeContextOptions,
): ChartContext {
  const units = unitsOf(spec, data);
  const dimensions = computeDimensions(box, options?.margins);

  const colorSources = units.flatMap(({ spec: unit, rows }) =>
    unit.encoding.color === undefined ? [] : [{ channel: unit.encoding.color, data: rows }],
  );
  const colorScale = nonEmpty(colorSources)
    ? resolveSharedColorScale(colorSources, {
        domain: seriesChartExtension(spec)?.series.map(({ key }) => key),
        palette: options?.colorPalette,
        overflowColor: options?.overflowColor,
      })
    : undefined;
  const stackings = units.map((unit) => stackingOf(unit, colorScale));

  const xPositional = sharedScale(
    units,
    stackings,
    'x',
    [0, dimensions.plot.width],
    spec.scales?.x,
  );
  const firstY = units.find((unit) => positional(unit.spec) && unit.spec.encoding.y)?.spec.encoding
    .y;
  const yPositional =
    firstY === undefined
      ? undefined
      : sharedScale(
          units,
          stackings,
          'y',
          yPixelRange(firstY, dimensions.plot.height),
          spec.scales?.y,
          options?.defaultZero,
        );
  const sizeUnit = units.find((unit) => unit.spec.encoding.size !== undefined);
  const sizeScale =
    sizeUnit?.spec.encoding.size === undefined
      ? undefined
      : resolveSizeScale(sizeUnit.spec.encoding.size, sizeUnit.rows);

  const layers = units.map((unit, index) =>
    buildGeometry(
      unit,
      dimensions.plot,
      xPositional,
      yPositional,
      colorScale,
      sizeScale,
      stackings[index],
    ),
  );
  const [geometry = emptyGeometry('point')] = layers;
  return {
    dimensions,
    scales: buildScales(xPositional, yPositional, colorScale, sizeScale),
    geometry,
    layers,
    ticks: buildTicks(xPositional, yPositional),
  };
}

/** Whether an array has at least one element, typed as such. */
function nonEmpty<A>(array: ReadonlyArray<A>): array is readonly [A, ...A[]] {
  return array.length > 0;
}

/** Whether a spec's mark sits on the x / y scales (`tree` and `sector` lay themselves out). */
function positional(spec: ChartSpec): boolean {
  return spec.mark !== 'tree' && spec.mark !== 'sector';
}

/** The marks of a document with their rows: one, or one per layer. */
function unitsOf(spec: ChartDocument, data: DataRows | undefined): ReadonlyArray<Unit> {
  if (!isLayerSpec(spec)) return [{ spec, rows: resolveRows(spec.data, data) }];
  return spec.layer.map((layer, index) => ({
    spec: layerAsSpec(spec, index),
    rows:
      layer.data === undefined
        ? resolveRows(spec.data ?? { values: [] }, data)
        : resolveRows(layer.data, undefined),
  }));
}

/** One positional scale over every layer that encodes `axis`, or undefined when none does. */
function sharedScale(
  units: ReadonlyArray<Unit>,
  stackings: ReadonlyArray<Stacking | undefined>,
  axis: 'x' | 'y',
  pixelRange: readonly [number, number],
  hint: ScaleHint | undefined,
  defaultZero?: boolean,
): PositionalScale | undefined {
  const sources: ScaleSource[] = units.flatMap((unit, index) => {
    const channel = unit.spec.encoding[axis];
    if (channel === undefined || !positional(unit.spec)) return [];
    const stacking = stackings[index];
    return [
      {
        channel,
        mark: unit.spec.mark,
        data: unit.rows,
        rangeEnd: unit.spec.encoding[axis === 'x' ? 'x2' : 'y2'],
        extent: stacking?.axis === axis ? stackExtent(stacking) : undefined,
      },
    ];
  });
  return nonEmpty(sources)
    ? resolveSharedPositionalScale(sources, pixelRange, hint, defaultZero)
    : undefined;
}

/** How a stacked `bar` or `area` stacks its rows, or undefined when it doesn't stack. */
function stackingOf(unit: Unit, colorScale: ResolvedScale | undefined): Stacking | undefined {
  const stack = stackOf(unit.spec);
  const { x, y, color } = unit.spec.encoding;
  if (stack === undefined || x === undefined || y === undefined) return undefined;
  return stackRows({
    data: unit.rows,
    axis: stack.axis,
    offset: stack.offset,
    measure: stack.axis === 'y' ? y : x,
    position: stack.axis === 'y' ? x : y,
    color,
    colorScale,
  });
}

/** The y pixel range: top-down for categories, bottom-up for continuous values. */
function yPixelRange(channel: Channel, height: number): readonly [number, number] {
  return channel.type === 'nominal' || channel.type === 'ordinal' ? [0, height] : [height, 0];
}

function resolveRows(source: Data, data: DataRows | undefined): DataRows {
  if (data) return data;
  if (isInlineData(source)) return source.values;
  throw new Error(
    `Chart data is a ${source.ref.kind} reference ("${source.ref.id}"); the host must resolve it and pass rows to computeContext`,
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
  unit: Unit,
  plot: Box,
  xScale: PositionalScale | undefined,
  yScale: PositionalScale | undefined,
  colorScale: ResolvedScale | undefined,
  sizeScale: ResolvedScale | undefined,
  stacking: Stacking | undefined,
): Geometry {
  const { spec, rows } = unit;
  const { x, y, x2, y2, color, theta } = spec.encoding;
  if (spec.mark === 'tree') return buildTreeMark(spec, rows, plot, colorScale);
  if (spec.mark === 'sector') {
    return theta === undefined
      ? emptyGeometry('sector')
      : buildSectorGeometry({ data: rows, plot, theta, color, colorScale, options: spec.sector });
  }
  if (spec.mark === 'rule') {
    return buildRuleGeometry({ data: rows, plot, x, y, x2, y2, xScale, yScale, color, colorScale });
  }

  // Both positional encodings are required to produce geometry; without them
  // the chart renders as an empty plot (see the capability matrix).
  if (!x || !y || !xScale || !yScale) {
    return emptyGeometry(spec.mark);
  }

  const args = { data: rows, x, y, xScale, yScale, color, colorScale };

  return Match.value(spec.mark).pipe(
    Match.withReturnType<Geometry>(),
    Match.when('line', () => buildLineGeometry(args)),
    Match.when('area', () => buildAreaGeometry({ ...args, stacking })),
    Match.when('bar', () => buildBarGeometry({ ...args, x2, y2, stacking })),
    Match.when('rect', () => buildRectGeometry({ ...args, x2, y2 })),
    Match.when('point', () => buildPointGeometry({ ...args, size: spec.encoding.size, sizeScale })),
    Match.exhaustive,
  );
}

/** Each mark's geometry with nothing to draw. */
const EMPTY_GEOMETRY: {
  readonly [M in Geometry['mark']]: Extract<Geometry, { readonly mark: M }>;
} = {
  line: { mark: 'line', series: [] },
  area: { mark: 'area', series: [] },
  bar: { mark: 'bar', bars: [] },
  point: { mark: 'point', points: [] },
  tree: { mark: 'tree', nodes: [], links: [], outline: [] },
  rule: { mark: 'rule', rules: [] },
  rect: { mark: 'rect', rects: [] },
  sector: { mark: 'sector', center: { x: 0, y: 0 }, radius: 0, innerRadius: 0, sectors: [] },
};

const emptyGeometry = (mark: ChartSpec['mark']): Geometry => EMPTY_GEOMETRY[mark];
