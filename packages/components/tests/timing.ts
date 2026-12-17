/**
 * Waits for the browser suites, named for what they wait for. A timer a
 * component owns is driven with fake timers instead (see `Toaster.test.ts`'s
 * header); these are for what fake timers can't reach.
 *
 * @module tests/timing
 */

/** After the next paint: two animation frames, so focus moves and effects scheduled for the next frame have run. */
export const settled = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

/**
 * bits-ui settles a press outside a dismissable layer after a 10 ms debounce
 * (`DismissibleLayer`'s `onInteractOutside`), on the real clock.
 */
const BITS_OUTSIDE_PRESS_DEBOUNCE_MS = 10;

/**
 * Real time passing, where the behaviour is measured on the real clock
 * (pointer velocity from event timestamps, a smooth scroll, a debounce inside
 * a dependency). Name the constant the wait is derived from at the call site.
 */
export const elapse = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Long enough for bits-ui's outside-press debounce to have run, with margin for a loaded runner. */
export const outsidePressSettled = (): Promise<void> => elapse(BITS_OUTSIDE_PRESS_DEBOUNCE_MS * 5);
