/**
 * The shapes the chart components render.
 *
 * @module @thomasfosterau/components/charts/types
 */

/** One observation: a category (or ordered period) and its magnitude. */
export interface ChartPoint {
  /** The x-axis tick, already localised by the caller. */
  readonly label: string;
  readonly value: number;
}

/**
 * One series. `key` is stable identity, and identity is what picks the colour —
 * so a filter that removes a series never repaints the survivors.
 */
export interface ChartSeries {
  readonly key: string;
  /** The legend entry and the direct label, already localised. */
  readonly label: string;
  /**
   * The points, in x order, one per category. Every series shares the first
   * series' categories: a chart whose series disagree about the x axis is two
   * charts.
   */
  readonly points: readonly ChartPoint[];
}

/** How a `Chart` draws its values: as a line, a filled area, or bars. */
export type ChartKind = 'line' | 'area' | 'bar';

export interface NetworkNode {
  readonly id: string;
  readonly label: string;
  readonly kind: string;
  readonly href: string;
}

export interface NetworkEdge {
  readonly source: string;
  readonly target: string;
  readonly kind: string;
}
