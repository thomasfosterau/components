/**
 * The Page Up / Page Down arithmetic behind `Slider`, which bits-ui 2.20's
 * thumb keyboard handler does not cover. Pure, so the component's key handler
 * stays a dispatch and the arithmetic is testable on its own.
 *
 * @module
 */

/** The scale a slider moves over: its bounds and its step (a number, or explicit snap points). */
export interface SliderScale {
  readonly min: number;
  readonly max: number;
  readonly step: number | readonly number[];
}

/** Index of the snap point nearest `value`. */
function nearestIndex(points: readonly number[], value: number): number {
  let best = 0;
  points.forEach((point, index) => {
    if (Math.abs(point - value) < Math.abs((points[best] ?? point) - value)) best = index;
  });
  return best;
}

/**
 * The value one page away from `current` in `direction` (`1` up, `-1` down):
 * a tenth of the scale, rounded to whole steps and never less than one. For
 * snap points, a tenth of the points, never less than one.
 */
export function pageStep(current: number, direction: 1 | -1, scale: SliderScale): number {
  const { min, max, step } = scale;
  if (typeof step === 'number') {
    return current + direction * step * Math.max(1, Math.round((max - min) / 10 / step));
  }
  const points = [...step].toSorted((a, b) => a - b);
  const jump = Math.max(1, Math.round(points.length / 10));
  const target = Math.min(
    points.length - 1,
    Math.max(0, nearestIndex(points, current) + direction * jump),
  );
  return points[target] ?? current;
}

/**
 * A large move from `current`: `largeStep` when given (snapped to the step
 * grid), else {@link pageStep}'s tenth of the scale.
 */
export function largeMove(
  current: number,
  direction: 1 | -1,
  scale: SliderScale,
  largeStep: number | undefined,
): number {
  const { min, step } = scale;
  if (largeStep === undefined || typeof step !== 'number')
    return pageStep(current, direction, scale);
  const target = current + direction * largeStep;
  return min + Math.round((target - min) / step) * step;
}

/** What happens when one thumb is moved into another. */
export type ThumbCollision = 'swap' | 'push' | 'none';

const inOrder = (values: readonly number[], gap: number): boolean =>
  values.every((value, index) => index === 0 || value - (values[index - 1] ?? value) >= gap);

/** `none`: the moved thumb stops `gap` short of its neighbours, or at the scale's ends. */
function stopAt(
  previous: readonly number[],
  moved: number,
  target: number,
  gap: number,
  scale: SliderScale,
): number[] {
  const lower = moved === 0 ? scale.min : (previous[moved - 1] ?? scale.min) + gap;
  const upper =
    moved === previous.length - 1 ? scale.max : (previous[moved + 1] ?? scale.max) - gap;
  return previous.map((value, index) =>
    index === moved ? Math.min(upper, Math.max(lower, target)) : value,
  );
}

/** `push`: the moved thumb carries its neighbours along, `gap` apart, until they reach the ends. */
function pushFrom(
  previous: readonly number[],
  moved: number,
  target: number,
  gap: number,
  scale: SliderScale,
): number[] {
  const last = previous.length - 1;
  const at = Math.min(scale.max - (last - moved) * gap, Math.max(scale.min + moved * gap, target));
  return previous.map((value, index) => {
    const offset = (index - moved) * gap;
    if (index > moved) return Math.max(value, at + offset);
    if (index < moved) return Math.min(value, at + offset);
    return at;
  });
}

/**
 * The values a range slider settles on after one thumb moves from `previous`
 * to `next`, keeping thumbs at least `gap` apart. `swap` takes `next` as it is
 * (bits-ui already swapped the crossing thumbs) or refuses it when too close;
 * `none` stops the moved thumb at its neighbour; `push` moves the neighbours
 * along until they reach the scale's ends.
 */
export function settleThumbs(
  previous: readonly number[],
  next: readonly number[],
  gap: number,
  scale: SliderScale,
  collision: ThumbCollision,
): readonly number[] {
  if (collision === 'swap') return inOrder(next, gap) ? next : previous;
  const moved = next.findIndex((value, index) => value !== previous[index]);
  const target = next[moved];
  if (target === undefined) return next;
  return collision === 'none'
    ? stopAt(previous, moved, target, gap, scale)
    : pushFrom(previous, moved, target, gap, scale);
}

const KEY_DIRECTION: Readonly<Record<string, 1 | -1>> = {
  PageUp: 1,
  PageDown: -1,
  ArrowUp: 1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowLeft: -1,
};

/**
 * Which way a large-move key goes: Page Up / Page Down always, an arrow only
 * with Shift (bits-ui handles plain arrows). `mirrored` flips Left and Right.
 */
export function largeKeyDirection(
  event: { readonly key: string; readonly shiftKey: boolean },
  mirrored: boolean,
): 1 | -1 | undefined {
  const direction = KEY_DIRECTION[event.key];
  if (direction === undefined || (event.key.startsWith('Arrow') && !event.shiftKey))
    return undefined;
  const flip = mirrored && (event.key === 'ArrowLeft' || event.key === 'ArrowRight');
  return flip ? (direction === 1 ? -1 : 1) : direction;
}
