/**
 * Why a dialog was asked to close: Escape, a press outside it, its corner
 * close button, focus leaving a non-modal dialog, or a `Drawer` swiped away. Programmatic closes (`open = false`, an `actions` `close`)
 * are not requests and can't be refused.
 */
export type CloseReason = 'escape-key' | 'outside-press' | 'close-button' | 'focus-out' | 'swipe';

/** Called before a dialog closes on the reader's request; return `false` to keep it open. */
export type CloseRequest = (reason: CloseReason) => boolean | void;

/** Focus moved from inside the event's target to an element outside it (not to nothing, such as another window). */
export function focusLeft(event: FocusEvent): boolean {
  const next = event.relatedTarget;
  return (
    next instanceof Node &&
    event.currentTarget instanceof Node &&
    !event.currentTarget.contains(next)
  );
}
