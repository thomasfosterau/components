/**
 * Arrow keys for a list of navigation links. Every link stays in the Tab
 * order (this is not roving focus); the arrows are a shortcut on top.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';
import { arrowKeys, step, type ListOrientation } from './list-navigation.ts';

const isList = (element: Element): boolean => element.matches('ul, ol, [role="list"]');

/** The list an element belongs to: its nearest list ancestor. */
const listOf = (element: Element): Element | null =>
  element.parentElement?.closest('ul, ol, [role="list"]') ?? null;

/** Whether a link can take focus: shown, and not `aria-disabled`. */
const reachable = (link: HTMLElement): boolean =>
  link.getAttribute('aria-disabled') !== 'true' && link.tabIndex >= 0 && link.checkVisibility();

/** Laid out in a row (a horizontal daisyUI menu, a flex row) or a column. */
const orientationOf = (list: Element): Exclude<ListOrientation, 'both'> => {
  const { display, flexDirection } = getComputedStyle(list);
  return display.includes('flex') && flexDirection.startsWith('row') ? 'horizontal' : 'vertical';
};

/**
 * An attachment for a list (`ul`, `ol` or `role="list"`) of links: Down / Up
 * in a vertical list, Right / Left in a horizontal one (swapped in RTL),
 * read from the list's layout unless `orientation` is given. Focus stops at
 * either end; `aria-disabled` and hidden links are skipped; a nested list's
 * links are left to that list. An arrow with a modifier, or one whose
 * default the app cancelled, is left alone, and the default is cancelled
 * only when focus moves, so an arrow on the last link still scrolls the page.
 */
export const navigationArrows =
  (orientation?: Exclude<ListOrientation, 'both'>): Attachment<HTMLElement> =>
  (list) => {
    const onkeydown = (event: KeyboardEvent): void => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      if (!(event.target instanceof HTMLElement)) return;
      const from = event.target.closest('a[href]');
      if (!(from instanceof HTMLElement) || listOf(from) !== list) return;
      const keys = arrowKeys(
        orientation ?? orientationOf(list),
        getComputedStyle(list).direction === 'rtl' ? 'rtl' : 'ltr',
      );
      const delta = keys.next.includes(event.key) ? 1 : keys.previous.includes(event.key) ? -1 : 0;
      if (delta === 0) return;
      const links = [...list.querySelectorAll<HTMLElement>('a[href]')].filter(
        (link) => listOf(link) === list,
      );
      const index = links.indexOf(from);
      const next = step(
        { index, count: links.length, available: (at) => reachable(links[at]!) },
        delta,
      );
      if (next === index || next < 0) return;
      event.preventDefault();
      links[next]?.focus();
    };
    if (!isList(list)) return;
    list.addEventListener('keydown', onkeydown);
    return () => list.removeEventListener('keydown', onkeydown);
  };
