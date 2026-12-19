import type { ChartDocument, ChartSpec, Datum, Extensions, UnsupportedMarkSpec } from './types.ts';
import { SPEC_VERSION } from './types.ts';

export interface ChartPoint {
  readonly label: string;
  readonly value: number;
}

export interface ChartSeries {
  readonly key: string;
  readonly label: string;
  readonly points: readonly ChartPoint[];
}

export type ChartKind = 'line' | 'area' | 'bar';

export interface SeriesChartLabel {
  readonly key: string;
  readonly label: string;
}

export interface SeriesChartExtension {
  readonly series: ReadonlyArray<SeriesChartLabel>;
  readonly description?: string;
  readonly categoryLabel?: string;
  readonly tableLabel?: string;
  readonly legendLabel?: string;
}

export interface SeriesSpecOptions {
  readonly title?: string | undefined;
  readonly description?: string | undefined;
  readonly categoryLabel?: string | undefined;
  readonly tableLabel?: string | undefined;
  readonly legendLabel?: string | undefined;
}

export const SERIES_CHART_EXTENSION = 'seriesChart';

const optionalString = (
  value: Record<string, unknown>,
  key: keyof Omit<SeriesChartExtension, 'series'>,
): Pick<SeriesChartExtension, typeof key> | {} =>
  typeof value[key] === 'string' ? { [key]: value[key] } : {};

export function seriesChartExtension(
  spec: ChartDocument | UnsupportedMarkSpec,
): SeriesChartExtension | undefined {
  const extensions: Extensions | undefined = spec.extensions;
  const value: unknown = extensions?.[SERIES_CHART_EXTENSION];
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record['series'])) return undefined;
  const series: SeriesChartLabel[] = [];
  for (const entry of record['series'] as unknown[]) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return undefined;
    const label = entry as Record<string, unknown>;
    if (typeof label['key'] !== 'string' || typeof label['label'] !== 'string') return undefined;
    series.push({ key: label['key'], label: label['label'] });
  }
  return {
    series,
    ...optionalString(record, 'description'),
    ...optionalString(record, 'categoryLabel'),
    ...optionalString(record, 'tableLabel'),
    ...optionalString(record, 'legendLabel'),
  };
}

export function seriesSpec(
  series: ReadonlyArray<ChartSeries>,
  kind: ChartKind = 'line',
  options: SeriesSpecOptions = {},
): ChartSpec {
  const values: Datum[] = series.flatMap((entry) =>
    entry.points.map((point, index) => ({
      category: point.label,
      value: point.value,
      series: entry.key,
      index,
    })),
  );
  const extension: SeriesChartExtension = {
    series: series.map(({ key, label }) => ({ key, label })),
    ...(options.description === undefined ? {} : { description: options.description }),
    ...(options.categoryLabel === undefined ? {} : { categoryLabel: options.categoryLabel }),
    ...(options.tableLabel === undefined ? {} : { tableLabel: options.tableLabel }),
    ...(options.legendLabel === undefined ? {} : { legendLabel: options.legendLabel }),
  };
  return {
    specVersion: SPEC_VERSION,
    mark: kind,
    encoding: {
      x: { field: 'category', type: 'nominal' },
      y: { field: 'value', type: 'quantitative' },
      color: { field: 'series', type: 'nominal' },
    },
    data: { values },
    scales: {
      x: {
        domain: [...new Set(series.flatMap((entry) => entry.points.map((point) => point.label)))],
      },
      y: { zero: true },
    },
    ...(options.title === undefined ? {} : { config: { title: options.title } }),
    extensions: { [SERIES_CHART_EXTENSION]: extension },
  };
}

export function seriesLabelMap(
  extension: SeriesChartExtension | undefined,
): ReadonlyMap<string, string> {
  return new Map(extension?.series.map(({ key, label }) => [key, label]));
}
