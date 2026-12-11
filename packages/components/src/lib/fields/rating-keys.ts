/**
 * The key arithmetic behind `Rating`'s slider: arrows step by one star (half
 * a star with `allowHalf`), ← / → follow the reading direction, Page Up /
 * Page Down step a whole star, Home / End go to 0 and `max`. Pure, so the
 * component's handler stays a dispatch.
 *
 * @module
 */

import type { Direction } from '../context.svelte.ts';

/** What a rating key works on. */
export interface RatingScale {
  readonly value: number;
  readonly max: number;
  readonly allowHalf: boolean;
  readonly dir: Direction;
}

const clamp = (value: number, max: number): number => Math.min(max, Math.max(0, value));

/** The value `key` takes the rating to, or `undefined` when it isn't a rating key. */
export function ratingKeyValue(
  key: string,
  { value, max, allowHalf, dir }: RatingScale,
): number | undefined {
  const step = allowHalf ? 0.5 : 1;
  const forward = dir === 'rtl' ? -step : step;
  const deltas: Readonly<Record<string, number>> = {
    ArrowUp: step,
    ArrowDown: -step,
    ArrowRight: forward,
    ArrowLeft: -forward,
    PageUp: 1,
    PageDown: -1,
  };
  if (key === 'Home') return 0;
  if (key === 'End') return max;
  const delta = deltas[key];
  return delta === undefined ? undefined : clamp(value + delta, max);
}

/**
 * The value a press at `position` (0 at the star's start edge, 1 at its end,
 * in reading order) on star `index` picks: the whole star, or with
 * `allowHalf`, its first half when the press is in the start half.
 */
export function ratingAtPointer(index: number, position: number, allowHalf: boolean): number {
  const whole = index + 1;
  return allowHalf && position < 0.5 ? whole - 0.5 : whole;
}

/** What a typed key does: the digits typed so far after it, and the value it sets, if any. */
export interface TypedRating {
  readonly sequence: string;
  readonly value?: number | undefined;
}

/**
 * A digit sets that many stars (when within `max`); with `allowHalf`, "."
 * then "5" after a digit adds half a star. `undefined` when `key` is no part
 * of a typed rating.
 */
export function typedRating(
  sequence: string,
  key: string,
  { max, allowHalf }: { readonly max: number; readonly allowHalf: boolean },
): TypedRating | undefined {
  const within = (value: number): number | undefined => (value <= max ? value : undefined);
  if (allowHalf && key === '.' && /^\d+$/.test(sequence)) return { sequence: `${sequence}.` };
  if (allowHalf && key === '5' && /^\d+\.$/.test(sequence))
    return { sequence: '', value: within(Number.parseFloat(`${sequence}5`)) };
  if (!/^\d$/.test(key)) return undefined;
  return { sequence: allowHalf ? key : '', value: within(Number(key)) };
}
