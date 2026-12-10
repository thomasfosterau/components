/**
 * Why a dialog was asked to close: Escape, a press outside it, or its corner
 * close button. Programmatic closes (`open = false`, an `actions` `close`)
 * are not requests and can't be refused.
 */
export type CloseReason = 'escape-key' | 'outside-press' | 'close-button';

/** Called before a dialog closes on the reader's request; return `false` to keep it open. */
export type CloseRequest = (reason: CloseReason) => boolean | void;
