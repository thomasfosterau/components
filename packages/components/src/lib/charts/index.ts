/**
 * `@thomasfosterau/components/charts` — one component, over a declarative
 * series spec, drawn as plain SVG.
 *
 * A separate entry point so it never sits on the always-loaded path of a
 * consumer that does not use it.
 *
 * @module
 */

/** @deprecated Use `seriesSpec` with `@thomasfosterau/charts/svelte`; removed in 0.14.0. */
export { default as Chart } from './Chart.svelte';
/** @deprecated Use the chart types from `@thomasfosterau/charts`; removed in 0.14.0. */
export type { ChartKind, ChartPoint, ChartSeries } from './types.ts';
