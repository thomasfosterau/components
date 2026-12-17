/**
 * The scale arithmetic behind `SliderBase`: where a value sits on the track,
 * which value a pointer position or a key gives, and which thumb a press
 * picks up. Pure, so the component stays a dispatch.
 *
 * @module
 */

import type { Direction } from '../context.svelte.ts';
import { largeKeyDirection, largeMove, type SliderScale } from './slider-keys.ts';

/** A value's position along the track, 0 to 100. */
export function percentOf(value: number, { min, max }: SliderScale): number {
  return max === min ? 0 : ((value - min) / (max - min)) * 100;
}

/**
 * Decimal places in `n`, so a sum like 0.1 + 0.2 snaps to 0.3. Read from the
 * exponent form, since `String(1e-7)` has no decimal point.
 */
function decimals(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const [mantissa = '', exponent = '0'] = n.toExponential().split('e');
  const fraction = (mantissa.split('.')[1] ?? '').length;
  return Math.max(0, fraction - Number(exponent));
}

/** `value` on the scale's grid: the nearest step, or the nearest snap point, within the bounds. */
export function snap(value: number, { min, max, step }: SliderScale): number {
  const clamped = Math.min(max, Math.max(min, value));
  if (typeof step !== 'number') {
    return step.reduce(
      (best, point) => (Math.abs(point - clamped) < Math.abs(best - clamped) ? point : best),
      step[0] ?? clamped,
    );
  }
  const stepped = min + Math.round((clamped - min) / step) * step;
  return Math.min(max, Number(stepped.toFixed(Math.min(100, decimals(step) + decimals(min)))));
}

/**
 * The value at `fraction` (0 at the track's start, 1 at its end, in screen
 * terms: left, or bottom when vertical), snapped. In RTL a horizontal track
 * starts on the right.
 */
export function valueAt(
  fraction: number,
  scale: SliderScale,
  layout: { readonly vertical: boolean; readonly dir: Direction },
): number {
  const along = layout.vertical || layout.dir === 'ltr' ? fraction : 1 - fraction;
  return snap(scale.min + along * (scale.max - scale.min), scale);
}

/** The thumb a press at `value` picks up: the nearest; on a tie, the one that can move that way. */
export function nearestThumb(values: readonly number[], value: number): number {
  let best = 0;
  values.forEach((entry, index) => {
    const distance = Math.abs(entry - value);
    const bestDistance = Math.abs((values[best] ?? entry) - value);
    if (distance < bestDistance || (distance === bestDistance && value > entry)) best = index;
  });
  return best;
}

/** The snap point one place from `current` in `direction`. */
function nextPoint(points: readonly number[], current: number, direction: 1 | -1): number {
  const sorted = points.toSorted((a, b) => a - b);
  const found =
    direction === 1 ? sorted.find((p) => p > current) : sorted.findLast((p) => p < current);
  return found ?? current;
}

const STEP_KEYS: Readonly<Record<string, 1 | -1>> = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
};

/**
 * Where a key moves a thumb from `current`, or `undefined` when it isn't a
 * slider key: arrows a step (← / → mirrored in a horizontal RTL track),
 * Shift+arrow, Page Up and Page Down a large step, Home and End the ends.
 */
export function keyValue(
  event: { readonly key: string; readonly shiftKey: boolean },
  current: number,
  scale: SliderScale,
  options: { readonly mirrored: boolean; readonly largeStep?: number | undefined },
): number | undefined {
  if (event.key === 'Home') return scale.min;
  if (event.key === 'End') return scale.max;
  const large = largeKeyDirection(event, options.mirrored);
  if (large !== undefined) return snap(largeMove(current, large, scale, options.largeStep), scale);
  const base = STEP_KEYS[event.key];
  if (base === undefined) return undefined;
  const sideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
  const direction = options.mirrored && sideways ? (base === 1 ? -1 : 1) : base;
  const { step } = scale;
  if (typeof step !== 'number') return nextPoint(step, current, direction);
  return snap(current + direction * step, scale);
}
