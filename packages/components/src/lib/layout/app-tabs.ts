/**
 * What `TabOverview` and `TabSwitcherBar` share: the card a tab shows, the
 * zoom between a page and its card, and arrow-key movement through a grid.
 *
 * @module
 */

import { flushSync } from 'svelte';
import type { Direction } from '../context.svelte.ts';
import { prefersReducedMotion } from 'svelte/motion';

/** One open tab, as its card shows it: the page's own summary rather than a screenshot. */
export interface AppTabCard {
  /** The tab's stable id. */
  readonly id: string;
  /** The current page's title. */
  readonly title: string;
  /** A one-line description, such as a Wikidata description. */
  readonly description?: string | undefined;
  /** A few sentences from the start of the page. */
  readonly extract?: string | undefined;
  /** The page's lead image, or a preview the app made. */
  readonly image?: { readonly src: string; readonly alt?: string | undefined } | undefined;
}

/** The `view-transition-name` the current page and its card share during the zoom. */
export const TAB_ZOOM_NAME = 'app-tab';

/** Whether the zoom runs: the View Transitions API is there and the reader allows motion. */
export function canZoom(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !prefersReducedMotion.current
  );
}

/**
 * Runs `update` inside a view transition, so the element named
 * {@link TAB_ZOOM_NAME} before it zooms into the one named so after it.
 * Where the zoom can't run, `update` runs at once. Resolves when the update
 * has applied (not when the animation ends).
 */
export function withTabZoom(update: () => void | Promise<void>): Promise<void> {
  if (!canZoom()) return Promise.resolve(update());
  return new Promise((resolve, reject) => {
    document.startViewTransition(async () => {
      try {
        await update();
        flushSync();
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  });
}

/**
 * Runs `update` inside a view transition that slides the page toward the
 * `next` or `previous` tab (`theme.css`), or crossfades it under reduced
 * motion. Where view transitions are missing, `update` runs at once.
 */
export function withTabSlide(
  direction: 'next' | 'previous',
  update: () => void | Promise<void>,
): Promise<void> {
  if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function') {
    return Promise.resolve(update());
  }
  const root = document.documentElement;
  root.dataset['tabSwitch'] = direction;
  return new Promise((resolve, reject) => {
    const transition = document.startViewTransition(async () => {
      try {
        await update();
        flushSync();
        resolve();
      } catch (error) {
        reject(error);
      }
    });
    void transition.finished
      .catch(() => undefined)
      .finally(() => {
        delete root.dataset['tabSwitch'];
      });
  });
}

/** Where a grid of `count` items, `columns` wide, sends focus from `index` on `key`; `undefined` for any other key. */
export function gridTarget(
  key: string,
  index: number,
  count: number,
  columns: number,
  dir: Direction,
): number | undefined {
  const next = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  const previous = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  const clamp = (to: number): number => Math.min(Math.max(to, 0), count - 1);
  switch (key) {
    case next:
      return clamp(index + 1);
    case previous:
      return clamp(index - 1);
    case 'ArrowDown':
      return index + columns < count ? index + columns : index;
    case 'ArrowUp':
      return index - columns >= 0 ? index - columns : index;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return undefined;
  }
}

/** How many columns a CSS grid lays out now. */
export function columnsOf(grid: HTMLElement): number {
  const tracks = getComputedStyle(grid)
    .gridTemplateColumns.split(' ')
    .filter((t) => t !== '');
  return Math.max(tracks.length, 1);
}
