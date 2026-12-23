/**
 * Focus for a panel that takes it: in on open, kept inside while it is the top
 * layer, and back where it was on close.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';
import { isTopLayer } from './layer.ts';

const TABBABLE =
  'a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** The one radio of its group that Tab reaches: the checked one, or all of them while none is. */
const isTabStop = (radio: HTMLInputElement, within: Element): boolean => {
  if (radio.checked || radio.name === '') return true;
  return ![...within.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked')].some(
    (other) => other.name === radio.name && other.form === radio.form,
  );
};

/** What Tab reaches inside `container`, in document order. */
export const tabbables = (container: Element): HTMLElement[] =>
  [...container.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled') &&
      element.closest('[inert]') === null &&
      element.checkVisibility({ visibilityProperty: true }) &&
      (!(element instanceof HTMLInputElement) ||
        element.type !== 'radio' ||
        isTabStop(element, container)),
  );

/** Where Tab goes from the last thing in `panel`, or Shift+Tab from the first; `undefined` in between. */
function wrapped(panel: HTMLElement, backwards: boolean): HTMLElement | undefined {
  const stops = tabbables(panel);
  const [first = panel, last = panel] = [stops[0], stops.at(-1)];
  const [edge, next] = backwards ? [first, last] : [last, first];
  const { activeElement } = panel.ownerDocument;
  return activeElement === edge || activeElement === panel ? next : undefined;
}

export interface FocusScopeOptions {
  /** Where focus returns when nothing else had it. */
  readonly trigger: () => HTMLElement | null | undefined;
  /** Whether focus moves in on open. */
  readonly entersOnOpen: () => boolean;
  /** Whether Tab and `focus()` are kept inside. */
  readonly traps: () => boolean;
  /** Focus went to a layer that opened over this one. */
  readonly onOvertaken?: (() => void) | undefined;
}

export const focusScope =
  ({ trigger, entersOnOpen, traps, onOvertaken }: FocusScopeOptions): Attachment<HTMLElement> =>
  (panel) => {
    const page = panel.ownerDocument;
    const before = page.activeElement;
    const listening = new AbortController();
    const { signal } = listening;
    let last: HTMLElement | undefined;

    const enter = (): void => {
      const target =
        last !== undefined && panel.contains(last) && last.matches(':not(:disabled)')
          ? last
          : (tabbables(panel)[0] ?? panel);
      target.focus({ preventScroll: true });
    };

    const frame = requestAnimationFrame(() => {
      if (entersOnOpen() && !panel.contains(page.activeElement)) enter();
    });

    page.addEventListener(
      'focusin',
      ({ target }) => {
        if (!(target instanceof HTMLElement)) return;
        if (panel.contains(target)) {
          last = target;
          return;
        }
        if (!traps()) {
          last = undefined;
          return;
        }
        if (isTopLayer(panel)) enter();
        else onOvertaken?.();
      },
      { signal, capture: true },
    );

    panel.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Tab' || event.defaultPrevented) return;
        if (!traps() || !isTopLayer(panel)) return;
        const next = wrapped(panel, event.shiftKey);
        if (next === undefined) return;
        event.preventDefault();
        // An outer dialog's trap would wrap it again.
        event.stopPropagation();
        next.focus();
      },
      { signal },
    );

    return () => {
      cancelAnimationFrame(frame);
      listening.abort();
      const active = page.activeElement;
      const lost = active === null || active === page.body || panel.contains(active);
      if (last === undefined || !lost) return;
      const back =
        before instanceof HTMLElement && before !== page.body && before.isConnected
          ? before
          : trigger();
      back?.focus({ preventScroll: true });
    };
  };

let locks = 0;
let unlock: (() => void) | undefined;

/**
 * Stop the page scrolling while attached, keeping the width its scrollbar took.
 * On the root element, because bits-ui's own lock is on `<body>` and lets go a
 * moment after its menu closes, which may be after a dialog the menu opened.
 */
export const lockScroll: Attachment<HTMLElement> = () => {
  const root = document.documentElement;
  const { style } = root;
  if (locks === 0) {
    const { overflow, paddingRight } = style;
    const scrollbar = innerWidth - root.clientWidth;
    if (scrollbar > 0) {
      const padding = Number.parseFloat(getComputedStyle(root).paddingRight) || 0;
      style.paddingRight = `${padding + scrollbar}px`;
    }
    style.overflow = 'hidden';
    unlock = () => {
      style.overflow = overflow;
      style.paddingRight = paddingRight;
    };
  }
  locks += 1;
  return () => {
    locks -= 1;
    if (locks === 0) unlock?.();
  };
};
