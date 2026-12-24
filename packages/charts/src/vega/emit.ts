import * as Match from 'effect/Match';
import * as Option from 'effect/Option';
import * as Result from 'effect/Result';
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

/** The Vega-Lite mark of a spec mark; none for `tree` or an unknown mark. */
const vegaLiteMarkOf = (mark: string): Option.Option<VegaLiteMarkDef['type']> =>
  Match.value(mark).pipe(
    Match.withReturnType<VegaLiteMarkDef['type']>(),
    Match.whenOr('bar', 'line', 'point', 'area', 'rule', 'rect', (same) => same),
    Match.when('sector', () => 'arc'),
    Match.option,
  );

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
  const emitted: Emitted<VegaLiteSpec> = isLayerSpec(spec)
    ? emitLayers(spec, options)
    : emitUnit(spec, options);
  return Result.getOrThrowWith(emitted, (error) => error);
}

type Emitted<A> = Result.Result<A, VegaLiteEmitError>;

/** What every emitted spec carries: the schema, the title and the size. */
const frameOf = ({ config }: ChartDocument, options?: EmitVegaLiteOptions) => ({
  $schema: VEGA_LITE_SCHEMA,
  ...(config?.title !== undefined ? { title: config.title } : {}),
  width: options?.width ?? ('container' as const),
  ...(options?.height !== undefined ? { height: options.height } : {}),
});

/** A single-mark document as a Vega-Lite unit spec. */
const emitUnit = (spec: ChartSpec, options?: EmitVegaLiteOptions): Emitted<VegaLiteUnitSpec> =>
  Result.gen(function* () {
    return {
      ...frameOf(spec, options),
      mark: yield* emitMark(spec),
      data: yield* emitData(spec.data, options?.rows),
      encoding: emitEncoding(spec.encoding, spec.scales),
    };
  });

/** A layered document as a layered Vega-Lite spec: the document's data on top, a layer's own inside it. */
const emitLayers = (spec: LayerSpec, options?: EmitVegaLiteOptions): Emitted<VegaLiteLayerSpec> =>
  Result.gen(function* () {
    return {
      ...frameOf(spec, options),
      ...(yield* emitOwnData(spec.data, options?.rows)),
      layer: yield* Result.all(spec.layer.map((layer) => emitLayer(layer, spec))),
    };
  });

/** The `data` of a layered document or of one layer, absent where it has none. */
const emitOwnData = (
  data: Data | undefined,
  rows?: ReadonlyArray<Datum>,
): Emitted<Pick<VegaLiteLayerSpec, 'data'>> => {
  if (rows) return Result.succeed({ data: { values: rows } });
  return data === undefined
    ? Result.succeed({})
    : Result.map(emitData(data), (emitted) => ({ data: emitted }));
};

/** One layer, with the document's tooltip and scales. */
const emitLayer = (
  layer: LayerSpec['layer'][number],
  spec: LayerSpec,
): Emitted<VegaLiteLayerSpec['layer'][number]> =>
  Result.gen(function* () {
    return {
      mark: yield* emitMark({
        mark: layer.mark,
        ...(spec.config === undefined ? {} : { config: spec.config }),
      }),
      ...(yield* emitOwnData(layer.data)),
      encoding: emitEncoding(layer.encoding, spec.scales),
    };
  });

/** A spec's Vega-Lite mark, with its tooltip and a sector's inner radius. */
function emitMark(spec: Pick<ChartSpec, 'mark' | 'config' | 'sector'>): Emitted<VegaLiteMarkDef> {
  if (spec.mark === 'tree') {
    return Result.fail(
      new VegaLiteEmitError(
        'Vega-Lite has no tree layout (that is full Vega); render a "tree" spec with a TS interpreter',
        'unsupported-mark',
      ),
    );
  }
  const inner = spec.sector?.innerRadius;
  return Result.map(
    Result.fromOption(
      vegaLiteMarkOf(spec.mark),
      () =>
        new VegaLiteEmitError(
          `Mark "${spec.mark}" is not one this emitter knows; render the spec with a TS interpreter`,
          'unsupported-mark',
        ),
    ),
    (type) => ({
      type,
      ...(spec.config?.tooltip !== undefined ? { tooltip: spec.config.tooltip } : {}),
      // The core's radius is half the shorter side; Vega-Lite's default arc radius is the same.
      ...(inner !== undefined && inner > 0
        ? { innerRadius: { expr: `min(width, height) / 2 * ${inner}` } }
        : {}),
    }),
  );
}

function emitData(data: Data, rows?: ReadonlyArray<Datum>): Emitted<VegaLiteData> {
  // Pre-resolved rows always win: they are what the chart should show.
  if (rows) return Result.succeed({ values: rows });

  if (isInlineData(data)) {
    return Result.succeed({ values: data.values });
  }

  if (isDataRef(data) && data.ref.kind === 'url') {
    return Result.succeed({ url: data.ref.id });
  }

  return Result.fail(
    new VegaLiteEmitError(
      `Vega-Lite cannot resolve ${data.ref.kind} data references; ` +
        'the host must resolve the data and pass rows via options.rows',
    ),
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
