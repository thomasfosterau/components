import * as Result from 'effect/Result';
import {
  isDataRef,
  isLayerSpec,
  layerAsSpec,
  validateSpec,
  type ChartDocument,
  type Data,
  type SpecDegradation,
  type UnsupportedMarkSpec,
} from '../spec/index.ts';
import { computeContext } from './context.ts';
import { buildDataTable, type DataTable, type DataTableOptions } from './table.ts';
import type { Box, ChartContext, ComputeContextOptions, DataRows } from './types.ts';

/** Options for {@link resolveChart}: the layout's, and the data table's. */
export interface ResolveChartOptions extends ComputeContextOptions, DataTableOptions {}

/**
 * The result of {@link resolveChart}: a validated spec with its geometry
 * and data table; a newer `1.N` spec whose mark this interpreter does not
 * know, with the data table to show in its place; or the message an
 * interpreter shows in place of the chart.
 */
export type ResolvedChart =
  | {
      readonly kind: 'ready';
      readonly spec: ChartDocument;
      readonly context: ChartContext;
      /** The chart's data as a table: the text alternative drawn beside it, visually hidden. */
      readonly table: DataTable;
      /** One table per mark: `table` alone, or one per layer of a layered document (spec 1.2). */
      readonly tables: ReadonlyArray<DataTable>;
      /** Present when the spec declared a newer `1.N`: the keys ignored to read it. */
      readonly degradation?: SpecDegradation | undefined;
    }
  | {
      readonly kind: 'unsupported';
      readonly spec: UnsupportedMarkSpec;
      /** The chart's data as a table, which the interpreter shows instead of a drawing. */
      readonly table: DataTable;
      readonly degradation: SpecDegradation;
      /** Why the chart is a table, in English, naming the mark. */
      readonly message: string;
    }
  | { readonly kind: 'error'; readonly message: string };

const MISSING_ROWS = 'Chart data is stored externally; pass resolved rows via the data prop';

/** The rows a chart shows: the caller's, else its inline values; `undefined` for an unresolved ref. */
function rowsOf(data: Data, rows: DataRows | undefined): DataRows | undefined {
  if (rows) return rows;
  return isDataRef(data) ? undefined : data.values;
}

/** What `build` returns, or the message of what it throws (`fallback` for a thrown non-error). */
function resolvedOr(build: () => ResolvedChart, fallback: string): ResolvedChart {
  return Result.try({
    try: build,
    catch: (error): ResolvedChart => ({
      kind: 'error',
      message: error instanceof Error ? error.message : fallback,
    }),
  }).pipe(Result.merge);
}

/** The `unsupported` outcome: the spec's data as a table, or an error when its rows are unusable. */
function resolveUnsupported(
  spec: UnsupportedMarkSpec,
  degradation: SpecDegradation,
  data: DataRows | undefined,
  options: ResolveChartOptions | undefined,
): ResolvedChart {
  const rows = rowsOf(spec.data, data);
  if (rows === undefined) return { kind: 'error', message: MISSING_ROWS };
  return resolvedOr(
    () => ({
      kind: 'unsupported',
      spec,
      table: buildDataTable(spec, rows, options),
      degradation,
      message: `Chart mark "${spec.mark}" (spec ${degradation.declaredVersion}) is not supported here; its data is shown as a table`,
    }),
    'Failed to read chart data',
  );
}

/** A document's tables: one, or one per layer, each with its layer's rows. */
function tablesOf(
  doc: ChartDocument,
  rows: DataRows | undefined,
  options: ResolveChartOptions | undefined,
): ReadonlyArray<DataTable> {
  if (!isLayerSpec(doc)) return [buildDataTable(doc, rows ?? [], options)];
  return doc.layer.map((layer, index) => {
    const layerRows = layer.data === undefined ? rows : rowsOf(layer.data, undefined);
    if (layerRows === undefined) throw new Error(MISSING_ROWS);
    return {
      ...buildDataTable(layerAsSpec(doc, index), layerRows, options),
      layer: { index, count: doc.layer.length },
    };
  });
}

/**
 * Validates a spec and computes its geometry and data table, turning every
 * failure into a message rather than a throw (`Invalid chart spec: …` for an
 * invalid spec): an invalid spec, a data
 * reference with no resolved rows, or an error from {@link computeContext}.
 * A newer `1.N` spec with a mark this interpreter does not know resolves to
 * `unsupported`, which the interpreters render as a visible data table. The
 * bundled Svelte `Chart` component is this function plus SVG.
 */
export function resolveChart(
  spec: unknown,
  box: Box,
  data?: DataRows,
  options?: ResolveChartOptions,
): ResolvedChart {
  const validation = validateSpec(spec);
  if (!validation.ok) {
    return validation.unsupported === undefined
      ? { kind: 'error', message: `Invalid chart spec: ${validation.errors[0] ?? ''}` }
      : resolveUnsupported(
          validation.unsupported.spec,
          validation.unsupported.degradation,
          data,
          options,
        );
  }
  const doc = validation.value;
  const rows = doc.data === undefined ? data : rowsOf(doc.data, data);
  if (rows === undefined && (!isLayerSpec(doc) || doc.data !== undefined))
    return { kind: 'error', message: MISSING_ROWS };
  return resolvedOr(() => {
    const tables = tablesOf(doc, rows, options);
    const [table = { caption: undefined, columns: [], rows: [] }] = tables;
    return {
      kind: 'ready',
      spec: doc,
      context: computeContext(doc, box, rows, options),
      table,
      tables,
      ...(validation.degradation === undefined ? {} : { degradation: validation.degradation }),
    };
  }, 'Failed to compute chart');
}
