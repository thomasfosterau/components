/**
 * `@thomasfosterau/charts/svelte`
 *
 * Layer 3 interpreters: Svelte 5 components rendering portable chart specs
 * and node-link data as SVG. Shipped as `.svelte` source by
 * `svelte-package`, so the consumer's Svelte compiles it.
 */

export { default as Chart } from './Chart.svelte';
export { default as NetworkGraph } from './NetworkGraph.svelte';
export type { NetworkEdge, NetworkNode } from './network.ts';
