import {
  isDataRef,
  isInlineData,
  isLayerSpec,
  type ChartDocument,
  type ChartSpec,
  type Channel,
  type Data,
  type Datum,
  type LayerSpec,
  type ScaleHint,
  type Scales,
} from '../spec/index.ts';
import type {
  VegaLiteData,
  VegaLiteEncoding,
  VegaLiteFieldDef,
  VegaLiteLayerSpec,
  VegaLiteMarkDef,
  VegaLiteSpec,
  VegaLiteUnitSpec,
} from './types.ts';

/** The Vega-Lite schema the emitter targets. */
export const VEGA_LITE_SCHEMA = 'https://vega.github.io/schema/vega-lite/v6.json';

/** The Vega-Lite mark of a spec mark, or undefined when there is none (`tree`, or an unknown mark). */
function vegaLiteMarkOf(mark: string): VegaLiteMarkDef['type'] | undefined {
  switch (mark) {
    case 'bar':
    case 'line':
    case 'point':
    case 'area':
    case 'rule':
    case 'rect':
      return mark;
    case 'sector':
      return 'arc';
    default:
      return undefined;
  }
}

/** Options for {@link emitVegaLite}. */
export interface EmitVegaLiteOptions {
  /**
   * Resolved data rows for specs whose data is a `query` or `node` reference.
   * Vega-Lite has no concept of host data references, so the host must
   * pre-resolve them (see the capability matrix).
   */
  readonly rows?: ReadonlyArray<Datum> | undefined;
  /** Chart width. Defaults to 'container' (responsive). */
  readonly width?: number | 'container' | undefined;
  /** Chart height in pixels. */
  readonly height?: number | undefined;
}

/** Why a spec could not be emitted: a mark Vega-Lite has no equivalent for, or data the host must resolve. */
export type VegaLiteEmitErrorReason = 'unsupported-mark' | 'unresolved-data';

/**
 * Thrown when a spec cannot be represented in Vega-Lite. `reason` says
 * which way, so a host can fall back without parsing the message: on
 * `'unsupported-mark'` (the `tree` mark, ⛔ in the capability matrix) render
 * the spec with a TS interpreter instead, which also carries the
 * nested-list text alternative.
 */
export class VegaLiteEmitError extends Error {
  override readonly name = 'VegaLiteEmitError';
  readonly reason: VegaLiteEmitErrorReason;

  constructor(message: string, reason: VegaLiteEmitErrorReason = 'unresolved-data') {
    super(message);
    this.reason = reason;
  }
}

/**
 * Emits a Vega-Lite specification from a portable chart spec.
 *
 * This is the escape hatch / SSR fallback interpreter, and doubles as the
 * proof that the portable spec is genuinely Vega-Lite-shaped: marks and
 * typed encodings translate one-to-one. `config.title` becomes `title`,
 * `config.tooltip` becomes `mark.tooltip`, and `scales.x` / `scales.y` become
 * the x and y `scale` (`domain`, `nice`, `zero`). Data comes from
 * `options.rows` if given, else inline `values`, else a `url` ref's `id` as
 * `url`. The test suite compiles every emitted spec with the real Vega-Lite
 * compiler.
 *
 * Spec 1.2: `rule` and `rect` map to the marks of the same name and
 * `sector` to `arc` (`theta`, with `sector.innerRadius` as an expression
 * of the view's size); a channel's `stack` becomes its `stack` (`"none"` is
 * `null`); and a layered document becomes a layered spec, each layer with
 * its own `data` where it has one.
 *
 * Web-only `extensions` are ignored, per the capability matrix.
 *
 * A newer `1.N` document reaches it already degraded: `parseSpec` has
 * dropped what this version does not know, so the emitted spec is the
 * known subset. A newer mark never becomes a `ChartSpec` (`validateSpec`
 * returns it as `unsupported`; render it with a TS interpreter's data-table
 * fallback); one forced through a cast throws, as the `tree` mark does.
 *
 * @throws {VegaLiteEmitError} with reason `'unsupported-mark'` for a `tree` or unknown mark, `'unresolved-data'` for a `query` / `node` ref without `rows`.
 */
export function emitVegaLite(spec: ChartSpec, options?: EmitVegaLiteOptions): VegaLiteUnitSpec;
export function emitVegaLite(spec: LayerSpec, options?: EmitVegaLiteOptions): VegaLiteLayerSpec;
export function emitVegaLite(spec: ChartDocument, options?: EmitVegaLiteOptions): VegaLiteSpec;
export function emitVegaLite(spec: ChartDocument, options?: EmitVegaLiteOptions): VegaLiteSpec {
  if (isLayerSpec(spec)) return emitLayers(spec, options);
  return {
    $schema: VEGA_LITE_SCHEMA,
    ...(spec.config?.title !== undefined ? { title: spec.config.title } : {}),
    mark: emitMark(spec),
    data: emitData(spec.data, options?.rows),
    encoding: emitEncoding(spec.encoding, spec.scales),
    width: options?.width ?? 'container',
    ...(options?.height !== undefined ? { height: options.height } : {}),
  };
}

/** A layered document as a layered Vega-Lite spec: the document's data on top, a layer's own inside it. */
function emitLayers(spec: LayerSpec, options?: EmitVegaLiteOptions): VegaLiteLayerSpec {
  const data =
    options?.rows !== undefined
      ? { values: options.rows }
      : spec.data === undefined
        ? undefined
        : emitData(spec.data, undefined);
  return {
    $schema: VEGA_LITE_SCHEMA,
    ...(spec.config?.title !== undefined ? { title: spec.config.title } : {}),
    ...(data === undefined ? {} : { data }),
    layer: spec.layer.map((layer) => ({
      mark: emitMark({
        mark: layer.mark,
        ...(spec.config === undefined ? {} : { config: spec.config }),
      }),
      ...(layer.data === undefined ? {} : { data: emitData(layer.data, undefined) }),
      encoding: emitEncoding(layer.encoding, spec.scales),
    })),
    width: options?.width ?? 'container',
    ...(options?.height !== undefined ? { height: options.height } : {}),
  };
}

/** A spec's Vega-Lite mark, with its tooltip and a sector's inner radius. */
function emitMark(spec: Pick<ChartSpec, 'mark' | 'config' | 'sector'>): VegaLiteMarkDef {
  if (spec.mark === 'tree') {
    throw new VegaLiteEmitError(
      'Vega-Lite has no tree layout (that is full Vega); render a "tree" spec with a TS interpreter',
      'unsupported-mark',
    );
  }
  const type = vegaLiteMarkOf(spec.mark);
  if (type === undefined) {
    throw new VegaLiteEmitError(
      `Mark "${spec.mark}" is not one this emitter knows; render the spec with a TS interpreter`,
      'unsupported-mark',
    );
  }
  const inner = spec.sector?.innerRadius;
  return {
    type,
    ...(spec.config?.tooltip !== undefined ? { tooltip: spec.config.tooltip } : {}),
    // The core's radius is half the shorter side; Vega-Lite's default arc radius is the same.
    ...(inner !== undefined && inner > 0
      ? { innerRadius: { expr: `min(width, height) / 2 * ${inner}` } }
      : {}),
  };
}

function emitData(data: Data, rows?: ReadonlyArray<Datum>): VegaLiteData {
  // Pre-resolved rows always win: they are what the chart should show.
  if (rows) return { values: rows };

  if (isInlineData(data)) {
    return { values: data.values };
  }

  if (isDataRef(data) && data.ref.kind === 'url') {
    return { url: data.ref.id };
  }

  throw new VegaLiteEmitError(
    `Vega-Lite cannot resolve ${data.ref.kind} data references; ` +
      'the host must resolve the data and pass rows via options.rows',
  );
}

function emitEncoding(encoding: ChartSpec['encoding'], scales?: Scales): VegaLiteEncoding {
  return {
    ...emitChannel('x', encoding.x, scales?.x),
    ...emitChannel('y', encoding.y, scales?.y),
    // Range ends map straight across: Vega-Lite's x2 / y2 take the primary
    // channel's type and scale, so only the field is emitted.
    ...(encoding.x2 ? { x2: { field: encoding.x2.field } } : {}),
    ...(encoding.y2 ? { y2: { field: encoding.y2.field } } : {}),
    ...emitChannel('theta', encoding.theta),
    ...emitChannel('color', encoding.color),
    ...emitChannel('size', encoding.size),
    ...emitChannel('opacity', encoding.opacity),
  };
}

function emitChannel(
  name: 'x' | 'y' | 'theta' | 'color' | 'size' | 'opacity',
  channel: Channel | undefined,
  hint?: ScaleHint,
): Partial<VegaLiteEncoding> {
  if (!channel) return {};

  const scale = emitScale(hint);
  const fieldDef: VegaLiteFieldDef = {
    field: channel.field,
    type: channel.type,
    ...(scale ? { scale } : {}),
    ...(channel.stack === undefined
      ? {}
      : { stack: channel.stack === 'none' ? null : channel.stack }),
  };
  return { [name]: fieldDef };
}

function emitScale(hint?: ScaleHint): VegaLiteFieldDef['scale'] | undefined {
  if (!hint) return undefined;
  const scale = {
    ...(hint.domain !== undefined ? { domain: hint.domain } : {}),
    ...(hint.nice !== undefined ? { nice: hint.nice } : {}),
    ...(hint.zero !== undefined ? { zero: hint.zero } : {}),
  };
  return Object.keys(scale).length > 0 ? scale : undefined;
}
