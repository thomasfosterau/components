/**
 * Public, dependency-free TypeScript types for the portable chart specification.
 *
 * These are hand-authored mirrors of the Effect Schema definitions in
 * `internal/`. They are the only types consumers see — no Effect types leak
 * through the package boundary. A type-parity test asserts these stay
 * structurally identical to the schema-derived types.
 *
 * Design invariants (see the capability matrix, https://github.com/thomasfosterau/components/blob/trunk/packages/charts/docs/capability-matrix.md):
 * - Grammar-level only: marks and encodings, never geometry, pixels, or
 *   renderer names.
 * - Every encoding channel carries an explicit `type`; interpreters
 *   reconstruct typed values from declared types, never by sniffing JSON.
 * - The portable subset targets the intersection of native charting
 *   vocabularies (Swift Charts, Compose). Web-only richness goes in
 *   `extensions` and degrades gracefully.
 * - Optional members are bare `prop?: T`, the one exception to the
 *   workspace's `T | undefined` rule: these types describe a JSON document,
 *   where a key is present with a value or absent and `undefined` does not
 *   exist. The schemas say the same (`Schema.optionalKey`), so `parseSpec`
 *   rejects a present-but-undefined key, and widening either side would make
 *   the emitted JSON Schema admit `null`.
 */

/** The current portable chart spec version; what a new spec should declare. */
export const SPEC_VERSION = '1.2';

/**
 * The spec versions this interpreter knows. `'1.1'` adds the `x2` / `y2`
 * range channels and the `tree` mark; `'1.2'` adds the `rule`, `rect` and
 * `sector` marks, the `theta` channel, the `stack` offset and layered
 * documents. Every earlier spec is a valid later one. A newer `'1.N'`
 * document is parsed as `'1.2'`, its unknown keys ignored (`validateSpec`
 * reports them). See https://github.com/thomasfosterau/components/blob/trunk/packages/charts/docs/spec.md#spec-versioning
 * for the minor-version rule.
 */
export type SpecVersion = '1' | '1.1' | '1.2';

/**
 * The mark (geometric primitive) used to render the chart.
 *
 * The intersection of the native charting vocabularies (Swift Charts
 * BarMark/LineMark/PointMark/AreaMark and their Compose equivalents), plus
 * `tree` (spec 1.1): a hierarchy of labelled nodes joined by links, laid
 * out by the core. It is the first mark outside the intersection, allowed
 * because the core lays it out with no renderer dependency and every
 * interpreter column has a normative degradation (https://github.com/thomasfosterau/components/blob/trunk/packages/charts/docs/capability-matrix.md).
 *
 * Spec 1.2 adds `rule` (a reference line: Swift Charts `RuleMark`, Vega-Lite
 * `rule`), `rect` (a rectangle spanning two ranges or two bands, as in a
 * heatmap: `RectangleMark`, `rect`) and `sector` (a pie or donut slice:
 * `SectorMark`, `arc`).
 */
export type Mark = 'bar' | 'line' | 'point' | 'area' | 'tree' | 'rule' | 'rect' | 'sector';

/**
 * The marks a layer may use (spec 1.2): those drawn on shared x and y
 * scales. `tree` and `sector` lay out their own space, so they stand alone.
 */
export type LayerMark = 'bar' | 'line' | 'point' | 'area' | 'rule' | 'rect';

/** Options of the `sector` mark (spec 1.2). Grammar-level only: no pixels. */
export interface SectorOptions {
  /**
   * The hole in the middle, as a fraction of the radius, from 0 up to (not
   * including) 1: 0 (the default) draws a pie, anything above a donut.
   */
  readonly innerRadius?: number;
}

/** Layout options of the `tree` mark (spec 1.1). Grammar-level only: no pixels. */
export interface TreeOptions {
  /** `vertical`: roots at the top (default). `horizontal`: roots at the start edge. */
  readonly orientation?: 'vertical' | 'horizontal';
  /** How a parent joins its children (default `orthogonal`). */
  readonly linkStyle?: 'orthogonal' | 'curved';
}

/**
 * The declared type of an encoded field.
 *
 * - `quantitative` — continuous numeric values
 * - `temporal` — points in time, encoded as ISO 8601 strings or epoch milliseconds
 * - `ordinal` — discrete, ordered categories
 * - `nominal` — discrete, unordered categories
 */
export type FieldType = 'quantitative' | 'ordinal' | 'nominal' | 'temporal';

/**
 * Spec 1.2: how bars or areas that share a position combine on the measure
 * axis. One-to-one with Vega-Lite's `stack` and Swift Charts'
 * `MarkStackingMethod`:
 *
 * - `zero` — stack from zero, negatives below it (Vega-Lite `"zero"`, Swift
 *   `.standard`); the default for a `bar` or `area` with a `color` channel
 * - `normalize` — stack to fractions of each position's total (`"normalize"`, `.normalized`)
 * - `center` — stack, then centre each stack on zero (`"center"`, `.center`)
 * - `none` — draw them over one another (`null`, `.unstacked`)
 */
export type StackOffset = 'zero' | 'normalize' | 'center' | 'none';

/**
 * A mapping from a data field to a visual channel, with an explicit type.
 * Interpreters read values by the declared `type`, never by sniffing.
 */
export interface Channel {
  /** The name of the field in each datum that this channel reads. */
  readonly field: string;
  /** The declared type of the field. Interpreters must respect this, never sniff values. */
  readonly type: FieldType;
  /**
   * Spec 1.2: how marks sharing a position combine. Only on the
   * quantitative measure channel (`x` or `y`) of a `bar` or `area`.
   */
  readonly stack?: StackOffset;
}

/**
 * Field-to-channel mappings. Every v1 mark needs `x` and `y` to draw anything;
 * `x2` / `y2` (spec 1.1) make a `bar` a range bar. `id` / `parent` / `label`
 * (spec 1.1) belong to the `tree` mark, which takes no positional channels.
 * `opacity` is parsed but not resolved by the core.
 */
export interface Encoding {
  readonly x?: Channel;
  readonly y?: Channel;
  /**
   * The end of a range on the x axis (spec 1.1): with `mark: 'bar'`, each
   * bar spans `x` to `x2`, a range bar (a Gantt row). Same `type` as `x`,
   * `quantitative` or `temporal`.
   */
  readonly x2?: Channel;
  /** The end of a range on the y axis (spec 1.1), as `x2` is for x. */
  readonly y2?: Channel;
  /** Spec 1.1, mark `tree`: the field naming each row. Ids are unique. */
  readonly id?: Channel;
  /** Spec 1.1, mark `tree`: the field holding the parent row's id; `null` or absent for a root. */
  readonly parent?: Channel;
  /** Spec 1.1, mark `tree`: the text of each node; defaults to its id. */
  readonly label?: Channel;
  /**
   * Spec 1.2, mark `sector`: the quantitative field giving each row its
   * share of the circle. Sectors run clockwise from twelve o'clock in data
   * order.
   */
  readonly theta?: Channel;
  readonly color?: Channel;
  readonly size?: Channel;
  readonly opacity?: Channel;
}

/** A single value inside a datum. Inline data rows are flat records of JSON primitives. */
export type DatumValue = string | number | boolean | null;

/** A single data row. */
export type Datum = { readonly [field: string]: DatumValue };

/** Inline data: small datasets embedded directly in the spec. */
export interface InlineData {
  readonly values: ReadonlyArray<Datum>;
}

/**
 * The kind of an external data reference.
 *
 * - `query` — a live query (e.g. a Durable Object or database query) known to the host
 * - `node` — another content node in the host document store
 * - `url` — an addressable resource returning JSON rows
 */
export type DataRefKind = 'query' | 'node' | 'url';

/** A reference to an externally stored dataset, resolved by the host/interpreter. */
export interface DataRef {
  readonly ref: {
    readonly kind: DataRefKind;
    readonly id: string;
  };
}

/** The chart's data: exactly one of inline values or an external reference. */
export type Data = InlineData | DataRef;

/**
 * Optional per-scale hints. Interpreters may infer or override these;
 * they are hints, not geometry.
 */
export interface ScaleHint {
  /**
   * Explicit domain. Numbers for quantitative, ISO strings for temporal,
   * category values for ordinal/nominal.
   */
  readonly domain?: ReadonlyArray<number | string>;
  /** Round the domain to human-friendly values. */
  readonly nice?: boolean;
  /**
   * Force the domain to include zero. The TS core defaults it to `true` on a
   * bar chart's quantitative axes and `false` elsewhere; an explicit hint wins.
   */
  readonly zero?: boolean;
}

/** Per-channel scale hints. */
export interface Scales {
  readonly x?: ScaleHint;
  readonly y?: ScaleHint;
}

/** Portable presentation hints honoured (or gracefully ignored) by every interpreter. */
export interface Config {
  /** The chart's title: its accessible name, and drawn above the plot by the Svelte and rich-text interpreters. */
  readonly title?: string;
  /** Whether tooltips are enabled. A trivial declarative hint — real interaction is per-platform. */
  readonly tooltip?: boolean;
}

/**
 * Web-only, non-portable hints (e.g. preferred renderer, interaction
 * descriptors). Native interpreters ignore this entirely.
 */
export type Extensions = { readonly [key: string]: unknown };

/**
 * The portable chart specification (Layer 1).
 *
 * This is the durable, cross-platform contract. It is pure JSON,
 * grammar-level, and versioned. Everything else — geometry cores, framework
 * components, renderers — is a per-platform interpreter of this spec.
 */
export interface ChartSpec {
  readonly specVersion: SpecVersion;
  readonly mark: Mark;
  readonly encoding: Encoding;
  readonly data: Data;
  readonly scales?: Scales;
  readonly config?: Config;
  readonly extensions?: Extensions;
  /** Spec 1.1: layout options of the `tree` mark; only valid with it. */
  readonly tree?: TreeOptions;
  /** Spec 1.2: options of the `sector` mark; only valid with it. */
  readonly sector?: SectorOptions;
}

/** One layer of a {@link LayerSpec} (spec 1.2). */
export interface Layer {
  readonly mark: LayerMark;
  readonly encoding: Encoding;
  /** The layer's own data; absent, it draws the document's. */
  readonly data?: Data;
}

/**
 * A layered chart (spec 1.2): several marks over the same x and y scales,
 * drawn in order, so later layers sit on top. A target line over bars, a
 * line with its points, a band behind a series. Every layer's `x` (and
 * every `y`) has the same declared type; scales are shared, and the scale
 * hints are the document's. Each layer has its own data, or draws the
 * document's.
 */
export interface LayerSpec {
  readonly specVersion: '1.2';
  readonly layer: readonly [Layer, ...Layer[]];
  /** The data of every layer that has none of its own. */
  readonly data?: Data;
  readonly scales?: Scales;
  readonly config?: Config;
  readonly extensions?: Extensions;
}

/** A chart document: a single-mark {@link ChartSpec}, or (spec 1.2) a {@link LayerSpec}. */
export type ChartDocument = ChartSpec | LayerSpec;

/**
 * A newer `1.N` document (N above the newest minor this interpreter knows)
 * whose `mark` this interpreter does not know. It carries the spec's known
 * fields, so an interpreter can render its data through the data-table
 * fallback; `validateSpec` returns it as `unsupported` on a failed result,
 * and `parseSpec` throws it on an `UnsupportedMarkError`. `specVersion` is
 * the newest version this interpreter knows; the version the document
 * declared is in its `SpecDegradation`. It has no `tree` or `sector`
 * options, which belong to their marks.
 */
export interface UnsupportedMarkSpec {
  readonly specVersion: SpecVersion;
  /** The mark the document names, which this interpreter does not know. */
  readonly mark: string;
  readonly encoding: Encoding;
  readonly data: Data;
  readonly scales?: Scales;
  readonly config?: Config;
  readonly extensions?: Extensions;
}
