/**
 * Places a popup against an anchor with CSS anchor positioning. The browser
 * does the flipping and shifting; this only writes the properties and reports
 * back which side the popup ended up on. A browser without anchor positioning
 * gets the same placement measured in script.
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
  /**
   * How far the popup moves along the side, in px: away from the edge `align`
   * names, or towards the end when centred.
   * @defaultValue `0`
   */
  readonly alignOffset?: number | undefined;
  /**
   * Flip to the other side, or along it, when the popup doesn't fit.
   * @defaultValue `true`
   */
  readonly avoidCollisions?: boolean | undefined;
  /**
   * Space kept between the popup and the viewport's edges, in px.
   * @defaultValue `0`
   */
  readonly collisionPadding?: number | Partial<Record<PopupSide, number>> | undefined;
  /**
   * Hide the popup while its anchor is scrolled out of view.
   * @defaultValue `true`
   */
  readonly hideWhenDetached?: boolean | undefined;
  /**
   * Which line of a wrapped inline anchor to place against, by its index in
   * `getClientRects()`; read when the popup mounts. By default the anchor's
   * whole box.
   */
  readonly line?: (() => number) | undefined;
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

/** The popup's edge that faces the anchor. */
const FACING: Record<PopupSide, PopupSide> = {
  bottom: 'top',
  top: 'bottom',
  right: 'left',
  left: 'right',
};

const SIDES: readonly PopupSide[] = ['top', 'right', 'bottom', 'left'];

type Edges = Record<PopupSide, number>;

/** The options with every default filled in, and the edges `align` runs between. */
interface Placement {
  readonly side: PopupSide;
  readonly align: PopupAlign;
  readonly offset: number;
  readonly alignOffset: number;
  readonly avoidCollisions: boolean;
  readonly hideWhenDetached: boolean;
  readonly padding: Edges;
  readonly start: PopupSide;
  readonly end: PopupSide;
}

const paddingOf = (padding: PositionedOptions['collisionPadding']): Edges =>
  typeof padding === 'number'
    ? { top: padding, right: padding, bottom: padding, left: padding }
    : { top: 0, right: 0, bottom: 0, left: 0, ...padding };

function placementOf({
  side = 'bottom',
  align = 'start',
  offset = 4,
  alignOffset = 0,
  avoidCollisions = true,
  hideWhenDetached = true,
  collisionPadding,
}: PositionedOptions): Placement {
  const [start, end] = VERTICAL.has(side)
    ? (['left', 'right'] as const)
    : (['top', 'bottom'] as const);
  const padding = paddingOf(collisionPadding);
  return {
    side,
    align,
    offset,
    alignOffset,
    avoidCollisions,
    hideWhenDetached,
    padding,
    start,
    end,
  };
}

let anchors = 0;

/** Give `anchor` one more anchor name; returns the name and its removal. */
function nameAnchor(anchor: HTMLElement | SVGElement): readonly [string, () => void] {
  anchors += 1;
  const name = `--positioned-${anchors}`;
  const previous = anchor.style.getPropertyValue('anchor-name');
  anchor.style.setProperty('anchor-name', previous === '' ? name : `${previous}, ${name}`);
  return [
    name,
    () => {
      const names = anchor.style
        .getPropertyValue('anchor-name')
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '' && entry !== name);
      if (names.length === 0) anchor.style.removeProperty('anchor-name');
      else anchor.style.setProperty('anchor-name', names.join(', '));
    },
  ];
}

/** An empty box that follows one line of the wrapped anchor called `name`, for a popup to anchor to. */
function lineMarker(name: string, box: DOMRectReadOnly, line: DOMRectReadOnly): HTMLElement {
  const marker = document.createElement('span');
  const { style } = marker;
  marker.ariaHidden = 'true';
  style.setProperty('position', 'fixed');
  style.setProperty('pointer-events', 'none');
  style.setProperty('position-anchor', name);
  style.setProperty('top', `calc(anchor(top) + ${line.top - box.top}px)`);
  style.setProperty('left', `calc(anchor(left) + ${line.left - box.left}px)`);
  style.setProperty('width', `${line.width}px`);
  style.setProperty('height', `${line.height}px`);
  return marker;
}

/** The insets and margins: the gap, the shift along the side and the padding. */
function setEdges(style: CSSStyleDeclaration, placement: Placement): void {
  const { align, alignOffset, padding, start, end } = placement;
  const facing = FACING[placement.side];
  // An inset narrows the area the popup may occupy, so it keeps the padding
  // on every edge but the ones the popup is placed from.
  const from = align === 'end' ? end : start;
  const placedFrom = align === 'center' ? [facing] : [facing, from];
  for (const edge of SIDES) {
    // Never `auto`: with one `auto` edge the popup goes to the other, away from its anchor.
    style.setProperty(edge, placedFrom.includes(edge) ? '0px' : `${padding[edge]}px`);
  }
  style.setProperty('margin', '0');
  style.setProperty(`margin-${facing}`, `${placement.offset}px`);
  if (alignOffset === 0) return;
  style.setProperty(`margin-${from}`, `${alignOffset}px`);
  if (align === 'center') style.setProperty(`margin-${end}`, `${-alignOffset}px`);
}

/** Leave the popup where it was asked for: by default a box that overflows its area is shifted back into view. */
function stayPut(style: CSSStyleDeclaration, { side, align }: Placement): void {
  const along = align === 'center' ? 'anchor-center' : align;
  const across = side === 'bottom' || side === 'right' ? 'start' : 'end';
  const [block, inline] = VERTICAL.has(side) ? [across, along] : [along, across];
  style.setProperty('align-self', `unsafe ${block}`);
  style.setProperty('justify-self', `unsafe ${inline}`);
}

/** Hand the placement to the browser. */
function anchorTo(style: CSSStyleDeclaration, name: string, placement: Placement): void {
  const { side, avoidCollisions } = placement;
  setEdges(style, placement);
  style.setProperty('position-anchor', name);
  style.setProperty('position-area', positionArea(side, placement.align));
  style.setProperty('position-try-fallbacks', avoidCollisions ? positionFallbacks(side) : 'none');
  if (!avoidCollisions) stayPut(style, placement);
  style.setProperty(
    'position-visibility',
    placement.hideWhenDetached ? 'anchors-visible' : 'always',
  );
  style.setProperty('--anchor-width', 'anchor-size(width)');
  style.setProperty('--anchor-height', 'anchor-size(height)');
}

/** The room beside `anchor` on a side, inside the padded viewport. */
function roomOn(side: PopupSide, anchor: DOMRectReadOnly, view: Edges, offset: number): number {
  const room: Edges = {
    top: anchor.top - view.top,
    bottom: view.bottom - anchor.bottom,
    left: anchor.left - view.left,
    right: view.right - anchor.right,
  };
  return room[side] - offset;
}

/** Where the popup's top left corner goes, measured: the browsers' anchor positioning, by hand. */
export function measuredPlacement(
  options: PositionedOptions,
  anchor: DOMRectReadOnly,
  popup: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
): { readonly left: number; readonly top: number } {
  const placement = placementOf(options);
  const { align, alignOffset, avoidCollisions, offset, padding } = placement;
  const view: Edges = {
    top: padding.top,
    left: padding.left,
    right: viewport.width - padding.right,
    bottom: viewport.height - padding.bottom,
  };
  const vertical = VERTICAL.has(placement.side);
  const needed = vertical ? popup.height : popup.width;
  const other = FACING[placement.side];
  const flips =
    avoidCollisions &&
    roomOn(placement.side, anchor, view, offset) < needed &&
    roomOn(other, anchor, view, offset) >= needed;
  const side = flips ? other : placement.side;

  const across: Edges = {
    top: anchor.top - offset - popup.height,
    bottom: anchor.bottom + offset,
    left: anchor.left - offset - popup.width,
    right: anchor.right + offset,
  };
  const [from, to, size] = vertical
    ? [anchor.left, anchor.right, popup.width]
    : [anchor.top, anchor.bottom, popup.height];
  const wanted: Record<PopupAlign, number> = {
    start: from + alignOffset,
    center: (from + to - size) / 2 + alignOffset,
    end: to - size - alignOffset,
  };
  const [low, high] = vertical ? [view.left, view.right] : [view.top, view.bottom];
  const along = avoidCollisions
    ? Math.max(low, Math.min(wanted[align], high - size))
    : wanted[align];
  return vertical ? { left: along, top: across[side] } : { left: across[side], top: along };
}

/** Whether the browser places popups itself. */
const anchorsInCss = (): boolean => CSS.supports('position-area', 'bottom span-right');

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
    const placement = placementOf(options);
    const line = options.line?.() ?? 0;
    const anchorBox = (): DOMRectReadOnly => {
      const lines = options.line === undefined ? [] : anchor.getClientRects();
      return lines.length > 1
        ? (lines[Math.min(line, lines.length - 1)] ?? anchor.getBoundingClientRect())
        : anchor.getBoundingClientRect();
    };

    const { style } = popup;
    style.setProperty('position', 'fixed');
    const inCss = anchorsInCss();
    const undo: (() => void)[] = [];
    if (inCss) {
      const [name, unname] = nameAnchor(anchor);
      undo.push(unname);
      let target = name;
      if (options.line !== undefined && anchor.getClientRects().length > 1) {
        const marker = lineMarker(name, anchor.getBoundingClientRect(), anchorBox());
        [target] = nameAnchor(marker);
        popup.before(marker);
        undo.push(() => marker.remove());
      }
      anchorTo(style, target, placement);
    } else {
      style.setProperty('inset', 'auto');
      style.setProperty('margin', '0');
    }

    const placeByHand = (box: DOMRectReadOnly): void => {
      const { left, top } = measuredPlacement(
        options,
        box,
        { width: popup.offsetWidth, height: popup.offsetHeight },
        { width: document.documentElement.clientWidth, height: innerHeight },
      );
      style.setProperty('left', `${left}px`);
      style.setProperty('top', `${top}px`);
      style.setProperty('--anchor-width', `${box.width}px`);
      style.setProperty('--anchor-height', `${box.height}px`);
    };
    const report = (): void => {
      const box = anchorBox();
      if (!inCss) placeByHand(box);
      popup.dataset['side'] = sideOf(popup.getBoundingClientRect(), box);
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
      const hidden = entry?.isIntersecting === false;
      popup.toggleAttribute('data-anchor-hidden', hidden);
      if (!inCss && placement.hideWhenDetached) {
        style.setProperty('visibility', hidden ? 'hidden' : 'visible');
      }
      schedule();
    });
    seen.observe(anchor);

    return () => {
      cancelAnimationFrame(pending);
      removeEventListener('scroll', schedule, { capture: true });
      removeEventListener('resize', schedule);
      resized.disconnect();
      seen.disconnect();
      for (const step of undo) step();
    };
  };
