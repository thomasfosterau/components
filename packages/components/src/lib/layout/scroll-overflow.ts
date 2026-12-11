/**
 * What a scroll container has hidden past each edge, published on the element
 * itself: data attributes to style against and custom properties to fade the
 * edges by, written without a re-render.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';

/** How far the content runs past each edge of a scroll container, in pixels. */
export interface ScrollOverflow {
  readonly xStart: number;
  readonly xEnd: number;
  readonly yStart: number;
  readonly yEnd: number;
}

/**
 * Measure `node`. `x` edges are inline start and end, so under `dir="rtl"`
 * `xStart` is the distance hidden past the right edge.
 */
export function measureOverflow(node: HTMLElement): ScrollOverflow {
  const xRange = Math.max(0, node.scrollWidth - node.clientWidth);
  const yRange = Math.max(0, node.scrollHeight - node.clientHeight);
  // Under RTL `scrollLeft` runs from 0 at the start down to minus the range.
  const fromXStart = Math.min(xRange, Math.abs(node.scrollLeft));
  const fromYStart = Math.min(yRange, node.scrollTop);
  return {
    xStart: fromXStart,
    xEnd: xRange - fromXStart,
    yStart: fromYStart,
    yEnd: yRange - fromYStart,
  };
}

/** Sub-pixel layouts leave a pixel or so of "overflow" that nothing can scroll to. */
const SLACK = 1;

const EDGES = [
  ['xStart', 'x-start'],
  ['xEnd', 'x-end'],
  ['yStart', 'y-start'],
  ['yEnd', 'y-end'],
] as const;

/** Write `overflow` onto `node` as `data-*` attributes and `--scroll-area-overflow-*` properties. */
export function publishOverflow(node: HTMLElement, overflow: ScrollOverflow): void {
  for (const [key, edge] of EDGES) {
    const distance = overflow[key] > SLACK ? overflow[key] : 0;
    node.toggleAttribute(`data-overflow-${edge}`, distance > 0);
    node.style.setProperty(`--scroll-area-overflow-${edge}`, `${distance}px`);
  }
  node.toggleAttribute('data-has-overflow-x', overflow.xStart + overflow.xEnd > SLACK);
  node.toggleAttribute('data-has-overflow-y', overflow.yStart + overflow.yEnd > SLACK);
}

/** Whether `overflow` hides anything on either axis. */
export const overflows = (overflow: ScrollOverflow): boolean =>
  overflow.xStart + overflow.xEnd > SLACK || overflow.yStart + overflow.yEnd > SLACK;

/**
 * Keep `node`'s overflow published as it scrolls and as it or its children
 * resize, and report whether it overflows at all when that changes.
 */
export function scrollOverflow(
  onOverflowChange: (overflowing: boolean) => void,
): Attachment<HTMLElement> {
  return (node) => {
    let overflowing: boolean | undefined;
    const update = (): void => {
      const overflow = measureOverflow(node);
      publishOverflow(node, overflow);
      const next = overflows(overflow);
      if (next !== overflowing) {
        overflowing = next;
        onOverflowChange(next);
      }
    };
    const resize = new ResizeObserver(update);
    const watchChildren = (): void => {
      resize.disconnect();
      resize.observe(node);
      for (const child of node.children) resize.observe(child);
    };
    // Children come and go; each one's size changes the scroll range.
    const mutations = new MutationObserver(() => {
      watchChildren();
      update();
    });
    watchChildren();
    mutations.observe(node, { childList: true });
    node.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      node.removeEventListener('scroll', update);
      mutations.disconnect();
      resize.disconnect();
    };
  };
}
