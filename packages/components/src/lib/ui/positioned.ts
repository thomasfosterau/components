/**
 * Places a popup against an anchor with CSS anchor positioning, for popups
 * bits-ui doesn't own (a caret list, a floating panel, a map callout). The
 * browser does the flipping and shifting; this only writes the properties
 * and reports back which side the popup ended up on.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';

/** The side of the anchor the popup sits on. */
export type PopupSide = 'top' | 'right' | 'bottom' | 'left';

/** Where along that side the popup lines up with the anchor. */
export type PopupAlign = 'start' | 'center' | 'end';

export interface PositionedOptions {
  /** The element to place against, read when the popup mounts. */
  readonly anchor: () => Element | null | undefined;
  /**
   * The preferred side; the popup flips to the opposite one when it doesn't fit.
   * @defaultValue `'bottom'`
   */
  readonly side?: PopupSide | undefined;
  /**
   * `start` lines up the popup's left (or top) edge with the anchor's;
   * it shifts the other way when it doesn't fit.
   * @defaultValue `'start'`
   */
  readonly align?: PopupAlign | undefined;
  /**
   * The gap between anchor and popup, in px.
   * @defaultValue `4`
   */
  readonly offset?: number | undefined;
}

const VERTICAL = new Set<PopupSide>(['top', 'bottom']);

/** The across-the-side direction each alignment spans towards. */
const SPAN: Record<'vertical' | 'horizontal', Record<Exclude<PopupAlign, 'center'>, string>> = {
  vertical: { start: 'span-right', end: 'span-left' },
  horizontal: { start: 'span-bottom', end: 'span-top' },
};

/** The `position-area` for a side and alignment. */
export function positionArea(side: PopupSide, align: PopupAlign): string {
  if (align === 'center') return side;
  return `${side} ${SPAN[VERTICAL.has(side) ? 'vertical' : 'horizontal'][align]}`;
}

/** The `position-try-fallbacks`: flip to the other side first, then shift along it, then both. */
export function positionFallbacks(side: PopupSide): string {
  const [across, along] = VERTICAL.has(side)
    ? ['flip-block', 'flip-inline']
    : ['flip-inline', 'flip-block'];
  return `${across}, ${along}, ${across} ${along}`;
}

/** Which side of `anchor` the `popup` rectangle lies on: the one it overlaps least past. */
export function sideOf(popup: DOMRectReadOnly, anchor: DOMRectReadOnly): PopupSide {
  const gaps: [PopupSide, number][] = [
    ['bottom', popup.top - anchor.bottom],
    ['top', anchor.top - popup.bottom],
    ['right', popup.left - anchor.right],
    ['left', anchor.left - popup.right],
  ];
  return gaps.reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
}

const MARGIN: Record<PopupSide, string> = {
  bottom: 'margin-top',
  top: 'margin-bottom',
  right: 'margin-left',
  left: 'margin-right',
};

let anchors = 0;

/**
 * An attachment that positions its element against `anchor()`. The element
 * becomes `position: fixed` with `position-anchor`, `position-area` and
 * flip-then-shift fallbacks, and is hidden while the anchor is scrolled out
 * of view (`position-visibility`). It gets `--anchor-width` and
 * `--anchor-height` to size from, `data-side` with the side it settled on
 * (for an arrow), and `data-anchor-hidden` while the anchor is out of view.
 */
export const positioned =
  (options: PositionedOptions): Attachment<HTMLElement> =>
  (popup) => {
    const anchor = options.anchor();
    if (!(anchor instanceof HTMLElement || anchor instanceof SVGElement)) return;
    const side = options.side ?? 'bottom';
    anchors += 1;
    const name = `--positioned-${anchors}`;
    const previousName = anchor.style.getPropertyValue('anchor-name');
    anchor.style.setProperty(
      'anchor-name',
      previousName === '' ? name : `${previousName}, ${name}`,
    );

    const style = popup.style;
    style.setProperty('position', 'fixed');
    style.setProperty('inset', 'auto');
    style.setProperty('margin', '0');
    style.setProperty(MARGIN[side], `${options.offset ?? 4}px`);
    style.setProperty('position-anchor', name);
    style.setProperty('position-area', positionArea(side, options.align ?? 'start'));
    style.setProperty('position-try-fallbacks', positionFallbacks(side));
    style.setProperty('position-visibility', 'anchors-visible');
    style.setProperty('--anchor-width', 'anchor-size(width)');
    style.setProperty('--anchor-height', 'anchor-size(height)');

    const report = (): void => {
      popup.dataset['side'] = sideOf(popup.getBoundingClientRect(), anchor.getBoundingClientRect());
    };
    let pending = 0;
    const schedule = (): void => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(report);
    };
    schedule();
    addEventListener('scroll', schedule, { capture: true, passive: true });
    addEventListener('resize', schedule);
    const resized = new ResizeObserver(schedule);
    resized.observe(popup);
    resized.observe(anchor);
    const seen = new IntersectionObserver(([entry]) => {
      popup.toggleAttribute('data-anchor-hidden', entry?.isIntersecting === false);
      schedule();
    });
    seen.observe(anchor);

    return () => {
      cancelAnimationFrame(pending);
      removeEventListener('scroll', schedule, { capture: true });
      removeEventListener('resize', schedule);
      resized.disconnect();
      seen.disconnect();
      const names = anchor.style
        .getPropertyValue('anchor-name')
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '' && entry !== name);
      if (names.length === 0) anchor.style.removeProperty('anchor-name');
      else anchor.style.setProperty('anchor-name', names.join(', '));
    };
  };
