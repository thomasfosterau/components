/** `value` held within `[min, max]`. When `min` is above `max`, `min` wins. */
export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));
