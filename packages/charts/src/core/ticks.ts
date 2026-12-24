import * as Match from 'effect/Match';
import type { PositionalScale } from './scale.ts';
import type { Tick } from './types.ts';

/** Default tick count for continuous scales. */
export const DEFAULT_TICK_COUNT = 5;

/**
 * Computes axis ticks for a positional scale.
 *
 * - Continuous scales (linear, UTC) use d3's tick generation and formatting.
 *   UTC formatting is deterministic across machines and time zones.
 * - Categorical scales (band, point) emit one tick per category, centred on
 *   the band.
 */
export function computeTicks(scale: PositionalScale, count: number = DEFAULT_TICK_COUNT): Tick[] {
  return Match.value(scale).pipe(
    Match.withReturnType<Tick[]>(),
    Match.discriminatorsExhaustive('kind')({
      linear: ({ d3 }) => continuousTicks(d3, count),
      utc: ({ d3 }) => continuousTicks(d3, count),
      band: ({ d3 }) => {
        const bandwidth = d3.bandwidth();
        return d3
          .domain()
          .map((value) => ({ value, position: (d3(value) ?? 0) + bandwidth / 2, label: value }));
      },
      point: ({ d3 }) =>
        d3.domain().map((value) => ({ value, position: d3(value) ?? 0, label: value })),
    }),
  );
}

/** d3's own ticks and labels for a continuous scale. */
function continuousTicks<V extends number | Date>(
  d3: {
    (value: V): number;
    ticks: (count: number) => V[];
    tickFormat: (count: number) => (value: V) => string;
  },
  count: number,
): Tick[] {
  const format = d3.tickFormat(count);
  return d3.ticks(count).map((value) => ({ value, position: d3(value), label: format(value) }));
}
