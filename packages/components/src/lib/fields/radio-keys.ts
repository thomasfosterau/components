/**
 * The keyboard rules `RadioGroup` and `ColorSwatchGroup` share over native
 * radios: one tab stop, and arrows that move focus and wrap, in both
 * orientations as native radios do, following the reading direction. The
 * browser's own arrow handling is replaced so a read-only radio can take
 * focus without being picked, and so an unnamed group still behaves as one.
 */

import type { Direction } from '../context.svelte.ts';
import { itemFor } from '../ui/list-navigation.ts';

/** The value whose radio is in the tab order: the chosen one if enabled, else the first enabled one. */
export function radioTabStop(
  options: readonly { readonly value: string; readonly disabled?: boolean | undefined }[],
  value: string,
): string | undefined {
  const enabled = options.filter((option) => option.disabled !== true);
  return (enabled.find((option) => option.value === value) ?? enabled[0])?.value;
}

/**
 * Move focus for an arrow, Home or End on one of `group`'s radios, and return
 * the radio it landed on for the caller to pick; `undefined` when the key
 * isn't one of those.
 */
export function moveRadioFocus(
  event: KeyboardEvent,
  group: HTMLElement | null | undefined,
  dir: Direction,
): HTMLInputElement | undefined {
  if (!group) return undefined;
  const radios = [...group.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const next = itemFor(event, radios, {
    orientation: 'both',
    dir,
    loop: 'wrap',
    available: (radio) => !radio.disabled,
  });
  if (next === undefined) return undefined;
  event.preventDefault();
  next.focus();
  return next;
}
