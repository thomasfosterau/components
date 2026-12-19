/**
 * `@thomasfosterau/components/charts` — declarative series charts and
 * force-directed node-link graphs, drawn as plain SVG.
 *
 * A separate entry point so it never sits on the always-loaded path of a
 * consumer that does not use it.
 *
 * @module
 */

export { default as Chart } from './Chart.svelte';
export { default as NetworkGraph } from './NetworkGraph.svelte';
export type { ChartKind, ChartPoint, ChartSeries, NetworkEdge, NetworkNode } from './types.ts';
