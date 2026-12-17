import * as Schema from 'effect/Schema';
import * as Struct from 'effect/Struct';
import { Config } from './config.ts';
import { Data } from './data.ts';
import { Encoding } from './encoding.ts';
import { Extensions } from './extensions.ts';
import { LayerMark, Mark, SectorOptions, TreeOptions } from './mark.ts';
import { Scales } from './scales.ts';

// The `typeof X.Type` aliases below deliberately share their names with the
// public mirror types in `../types.ts`: `tests/spec/type-parity.test.ts`
// asserts each pair equal. Neither barrel re-exports this module.
// fallow-ignore-file duplicate-export

/**
 * The spec versions this interpreter accepts: `'1.1'` adds the `x2` / `y2`
 * channels and the `tree` mark; `'1.2'` the `rule`, `rect` and `sector`
 * marks, `stack`, `theta` and layers.
 */
const SpecVersion = Schema.Literals(['1', '1.1', '1.2']).annotate({
  identifier: 'SpecVersion',
  description: 'The portable chart spec version this document conforms to.',
});

/**
 * The portable chart specification (Layer 1).
 *
 * The durable, declarative, language-neutral chart description. Grammar-level
 * only: marks and encodings, never geometry, pixels, or renderer names.
 */
export const ChartSpec = Schema.Struct({
  specVersion: SpecVersion,
  mark: Mark,
  encoding: Encoding,
  data: Data,
  scales: Schema.optionalKey(Scales),
  config: Schema.optionalKey(Config),
  extensions: Schema.optionalKey(Extensions),
  tree: Schema.optionalKey(TreeOptions),
  sector: Schema.optionalKey(SectorOptions),
}).annotate({
  identifier: 'ChartSpec',
  title: 'Portable Chart Specification',
  description:
    'A renderer-agnostic, framework-agnostic, language-neutral chart description. ' +
    'Grammar-of-graphics level: mark + encodings + declared data types + data reference.',
});

/** One layer of a {@link LayerSpec}: a mark and its encoding, with data of its own or the document's. */
const Layer = Schema.Struct({
  mark: LayerMark,
  encoding: Encoding,
  data: Schema.optionalKey(
    Data.annotate({ description: "The layer's own data; absent, it draws the document's." }),
  ),
}).annotate({
  identifier: 'Layer',
  description: "Spec 1.2: one layer, drawn on the document's shared scales.",
});

/**
 * A layered chart (spec 1.2): several marks drawn over the same x and y
 * scales, in order, so later layers sit on top.
 */
export const LayerSpec = Schema.Struct({
  specVersion: Schema.Literal('1.2').annotate({
    description: 'Layers need spec 1.2 or later.',
  }),
  layer: Schema.NonEmptyArray(Layer),
  data: Schema.optionalKey(
    Data.annotate({ description: 'The data of every layer that has none of its own.' }),
  ),
  scales: Schema.optionalKey(Scales),
  config: Schema.optionalKey(Config),
  extensions: Schema.optionalKey(Extensions),
}).annotate({
  identifier: 'LayerSpec',
  title: 'Layered chart',
  description:
    'Spec 1.2: several marks over shared x and y scales, drawn in order. Each layer has its own ' +
    "data or draws the document's.",
});

/** A chart document: one mark, or several in layers. */
export const ChartDocument = Schema.Union([ChartSpec, LayerSpec]).annotate({
  identifier: 'ChartDocument',
  title: 'Portable Chart Document',
  description:
    'A portable chart: a single-mark ChartSpec, or (spec 1.2) a LayerSpec of several marks over shared scales.',
});

/**
 * A newer `1.N` document whose `mark` this interpreter does not know: the
 * spec's known fields, with `mark` any string and no `tree` or `sector`
 * options (they belong to their marks). Decoded only by the degrading parse, never by
 * the strict one, and not part of the JSON Schema.
 */
export const UnsupportedMarkSpec = Schema.Struct({
  ...Struct.omit(ChartSpec.fields, ['mark', 'tree', 'sector']),
  mark: Schema.String,
});

/** The decoded type of {@link UnsupportedMarkSpec}; the public mirror is `UnsupportedMarkSpec` in `../types.ts`. */
export type UnsupportedMarkSpec = typeof UnsupportedMarkSpec.Type;

/** The decoded type of {@link SpecVersion}; the public mirror is `SpecVersion` in `../types.ts`. */
export type SpecVersion = typeof SpecVersion.Type;

/** The decoded type of {@link ChartSpec}; the public mirror is `ChartSpec` in `../types.ts`. */
export type ChartSpec = typeof ChartSpec.Type;

/** The decoded type of {@link Layer}; the public mirror is `Layer` in `../types.ts`. */
export type Layer = typeof Layer.Type;

/** The decoded type of {@link LayerSpec}; the public mirror is `LayerSpec` in `../types.ts`. */
export type LayerSpec = typeof LayerSpec.Type;

/** The decoded type of {@link ChartDocument}; the public mirror is `ChartDocument` in `../types.ts`. */
export type ChartDocument = typeof ChartDocument.Type;
