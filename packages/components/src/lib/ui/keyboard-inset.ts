/**
 * Where a touch device's software keyboard covers the page, so content fixed
 * to the bottom can sit above it: a pure `keyboardStep` and the
 * `keyboardInset` attachment that feeds it and writes `--keyboard-inset`.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';

/** What the page looked like at one moment. */
export interface KeyboardSample {
  /** Whether a text field has focus: the only time a software keyboard is up. */
  readonly editing: boolean;
  /** The layout viewport's width and height (`innerWidth`, `innerHeight`). */
  readonly layoutWidth: number;
  readonly layoutHeight: number;
  /** The visual viewport's height, offset from the layout viewport's top, and pinch-zoom scale. */
  readonly visualHeight: number;
  readonly visualTop: number;
  readonly scale: number;
}

/** What `keyboardStep` concluded, carried into the next sample. */
export interface KeyboardState {
  /** Whether a software keyboard is up. */
  readonly up: boolean;
  /** How far, in CSS px, the keyboard covers the layout viewport's bottom; 0 where the layout viewport shrank to clear it. */
  readonly inset: number;
  /** Whether the viewport moved since the last sample, so a scroll into view can wait. */
  readonly resizing: boolean;
  /** The tallest layout viewport seen, by width, so a shrinking one (Android) is noticed. */
  readonly tallest: ReadonlyMap<number, number>;
  readonly last: KeyboardSample | undefined;
}

/** A keyboard covers at least this much; less is browser chrome moving. */
export const KEYBOARD_MIN_PX = 60;

export const initialKeyboardState: KeyboardState = {
  up: false,
  inset: 0,
  resizing: false,
  tallest: new Map(),
  last: undefined,
};

/**
 * The next state from one sample. A keyboard is up only while a text field
 * has focus, and when the visual viewport is more than `KEYBOARD_MIN_PX`
 * shorter than the layout viewport it shows (pinch-zoom shrinks the visual
 * viewport in CSS px but not on screen, so the scale is taken out), or when
 * the layout viewport has shrunk that much from its tallest at this width
 * (browsers that resize the page for the keyboard). Once up, it stays up
 * until focus leaves or the visual height changes again, so a late layout
 * resize can't hide it.
 */
export const keyboardStep = (state: KeyboardState, sample: KeyboardSample): KeyboardState => {
  const { last } = state;
  const tallest = new Map(state.tallest);
  const tallestHere = Math.max(tallest.get(sample.layoutWidth) ?? 0, sample.layoutHeight);
  tallest.set(sample.layoutWidth, tallestHere);
  const resizing =
    last !== undefined &&
    (last.visualHeight !== sample.visualHeight || last.layoutHeight !== sample.layoutHeight);
  const shown = sample.visualHeight * sample.scale;
  const covered = Math.max(0, sample.layoutHeight - sample.visualTop * sample.scale - shown);
  const shrunk = tallestHere - sample.layoutHeight;
  const detected = covered > KEYBOARD_MIN_PX || shrunk > KEYBOARD_MIN_PX;
  const kept = state.up && last !== undefined && last.visualHeight === sample.visualHeight;
  const up = sample.editing && (detected || kept);
  return { up, inset: up ? Math.round(covered) : 0, resizing, tallest, last: sample };
};

const textInputTypes = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
  'date',
  'datetime-local',
  'month',
  'time',
  'week',
]);

/** Whether an element takes typed text, and so brings up a software keyboard. */
export const isTextField = (element: Element | null): boolean => {
  if (element instanceof HTMLTextAreaElement) return !element.readOnly;
  if (element instanceof HTMLInputElement)
    return textInputTypes.has(element.type) && !element.readOnly;
  return element instanceof HTMLElement && element.isContentEditable;
};

/**
 * An attachment writing `--keyboard-inset` (in px) on its element while a
 * software keyboard covers the bottom of the page, and removing it
 * otherwise. Read it as `var(--keyboard-inset, 0px)` beside
 * `env(safe-area-inset-bottom)`. Where the browser resizes the page for
 * the keyboard (or the page sets `interactive-widget=resizes-content`) the
 * inset stays absent, because bottom-fixed content already clears it.
 */
export const keyboardInset = (): Attachment<HTMLElement> => (element) => {
  const { visualViewport } = window;
  if (visualViewport === null) return;
  let state = initialKeyboardState;
  const update = (): void => {
    state = keyboardStep(state, {
      editing: isTextField(document.activeElement),
      layoutWidth: window.innerWidth,
      layoutHeight: window.innerHeight,
      visualHeight: visualViewport.height,
      visualTop: visualViewport.offsetTop,
      scale: visualViewport.scale,
    });
    if (state.inset > 0) element.style.setProperty('--keyboard-inset', `${state.inset}px`);
    else element.style.removeProperty('--keyboard-inset');
  };
  const controller = new AbortController();
  const { signal } = controller;
  visualViewport.addEventListener('resize', update, { signal });
  visualViewport.addEventListener('scroll', update, { signal });
  window.addEventListener('resize', update, { signal });
  document.addEventListener('focusin', update, { signal });
  document.addEventListener('focusout', () => queueMicrotask(update), { signal });
  update();
  return () => {
    controller.abort();
    element.style.removeProperty('--keyboard-inset');
  };
};
