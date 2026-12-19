/**
 * `@thomasfosterau/charts`
 *
 * Layer 1 of the portable chart architecture: the durable, declarative,
 * language-neutral chart specification.
 *
 * Public surface: plain TypeScript types, parse/validate/encode functions,
 * and data type guards. The Effect Schema machinery is an internal
 * implementation detail and never crosses this boundary.
 */

export {
  SPEC_VERSION,
  type SpecVersion,
  type Mark,
  type LayerMark,
  type TreeOptions,
  type SectorOptions,
  type StackOffset,
  type FieldType,
  type Channel,
  type Encoding,
  type DatumValue,
  type Datum,
  type InlineData,
  type DataRefKind,
  type DataRef,
  type Data,
  type ScaleHint,
  type Scales,
  type Config,
  type Extensions,
  type ChartSpec,
  type Layer,
  type LayerSpec,
  type ChartDocument,
  type UnsupportedMarkSpec,
} from './types.ts';

export { isInlineData, isDataRef } from './guards.ts';

export {
  parseSpec,
  validateSpec,
  isLayerSpec,
  layerAsSpec,
  encodeSpec,
  SpecValidationError,
  UnsupportedMarkError,
  type SpecDegradation,
  type UnsupportedMark,
  type ValidationResult,
} from './parse.ts';

export { ganttSpec, type GanttFields, type GanttOptions } from './gantt.ts';

export {
  SERIES_CHART_EXTENSION,
  seriesChartExtension,
  seriesLabelMap,
  seriesSpec,
  type ChartKind,
  type ChartPoint,
  type ChartSeries,
  type SeriesChartExtension,
  type SeriesChartLabel,
  type SeriesSpecOptions,
} from './series.ts';
