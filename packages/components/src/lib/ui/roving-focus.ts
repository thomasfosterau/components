/**
 * Roving tabindex for a composite widget (`Toolbar`, `ToggleGroup`), read
 * from the DOM: every `[data-roving-item]` whose nearest root is this one
 * is an item, so a toggle set inside a toolbar joins the toolbar's arrow
 * order. Before script runs, every item is its own Tab stop.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';
import { readingDirection, type ComponentsContext, type Direction } from '../context.svelte.ts';
import { arrowKeys, target } from './list-navigation.ts';

/** The attribute that marks an element as one of a roving root's items. */
export const ROVING_ITEM = 'data-roving-item';
const ROVING_ROOT = 'data-roving-root';

/** How a roving root moves focus. */
export interface RovingFocus {
  readonly orientation: 'horizontal' | 'vertical';
  /** Arrow keys wrap from the last item to the first. */
  readonly loop: boolean;
  /** Resolves the reading direction, with the root's computed `direction` as the fallback. */
  readonly context: ComponentsContext;
  /** The Tab stop is the checked or selected item (`aria-checked` or `aria-selected`) when there is one, as in an APG radio group or tab list. */
  readonly preferSelected?: boolean | undefined;
  /** Called after a key moves focus onto `item`. */
  readonly onMove?: ((item: HTMLElement) => void) | undefined;
}

/** The item each root last held focus on; kept outside the attachment, which re-runs when its options change. */
const lastFocused = new WeakMap<HTMLElement, HTMLElement>();

const itemsOf = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(`[${ROVING_ITEM}]`)].filter(
    (item) => item.parentElement?.closest(`[${ROVING_ROOT}]`) === root,
  );

/** An item focus can land on: not natively disabled (`aria-disabled` ones stay), and not hidden in an overflow menu. */
function usable(item: HTMLElement): boolean {
  if ('disabled' in item && item.disabled === true) return false;
  if (item.hasAttribute('data-overflow-hidden')) return false;
  return item.checkVisibility();
}

const isSelected = (item: HTMLElement): boolean =>
  item.getAttribute('aria-checked') === 'true' || item.getAttribute('aria-selected') === 'true';

/** The one item that is a Tab stop: the checked one, else the last focused, else the first usable. */
function stopOf(
  root: HTMLElement,
  items: readonly HTMLElement[],
  preferSelected: boolean,
): HTMLElement | undefined {
  const checked = preferSelected
    ? items.find((item) => isSelected(item) && usable(item))
    : undefined;
  if (checked !== undefined) return checked;
  const last = lastFocused.get(root);
  if (last !== undefined && items.includes(last) && usable(last)) return last;
  return items.find(usable);
}

/**
 * Whether a text field keeps `key` for its caret: Home and End always, and
 * a Left or Right arrow until the caret is at the end it points to.
 */
function fieldKeeps(item: HTMLElement, key: string, dir: Direction): boolean {
  if (!(item instanceof HTMLInputElement) || item.selectionStart === null) return false;
  if (key === 'Home' || key === 'End') return true;
  const { next, previous } = arrowKeys('horizontal', dir);
  const { selectionStart: start, selectionEnd: end, value } = item;
  if (next.includes(key)) return !(start === value.length && end === value.length);
  if (previous.includes(key)) return !(start === 0 && end === 0);
  return false;
}

const MODIFIERS = ['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const;

/**
 * Make an element a roving-focus root. It handles keys in the capture phase
 * and keeps the ones it uses from the item, so a menu trigger in a vertical
 * toolbar leaves ↑ / ↓ to the toolbar. An arrow with a modifier is left alone.
 */
export function rovingFocus(options: RovingFocus): Attachment<HTMLElement> {
  return (root) => {
    const { orientation, loop, context, preferSelected = false, onMove } = options;
    root.setAttribute(ROVING_ROOT, '');

    const sync = (): void => {
      const items = itemsOf(root);
      const stop = stopOf(root, items, preferSelected);
      for (const item of items) {
        const index = item === stop ? 0 : -1;
        if (item.tabIndex !== index || !item.hasAttribute('tabindex')) item.tabIndex = index;
      }
    };

    const onkeydown = (event: KeyboardEvent): void => {
      if (MODIFIERS.some((modifier) => event[modifier])) return;
      const items = itemsOf(root);
      const from = items.find(
        (item) => event.target instanceof Node && item.contains(event.target),
      );
      if (from === undefined) return;
      const dir = readingDirection(context, root);
      if (fieldKeeps(from, event.key, dir)) return;
      const next = target(event.key, {
        index: items.indexOf(from),
        count: items.length,
        orientation,
        dir,
        loop: loop ? 'wrap' : 'none',
        available: (index) => {
          const item = items[index];
          return item !== undefined && usable(item);
        },
      });
      const item = next === undefined ? undefined : items[next];
      if (item === undefined) return;
      event.preventDefault();
      event.stopPropagation();
      if (item === from) return;
      item.focus();
      if (item instanceof HTMLInputElement) item.select();
      onMove?.(item);
    };

    const onfocusin = (event: FocusEvent): void => {
      const item = itemsOf(root).find((candidate) => candidate === event.target);
      if (item === undefined) return;
      lastFocused.set(root, item);
      sync();
    };

    const observer = new MutationObserver(sync);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        'disabled',
        'aria-checked',
        'aria-selected',
        'data-overflow-hidden',
        'style',
        'hidden',
        ROVING_ITEM,
      ],
    });
    root.addEventListener('keydown', onkeydown, { capture: true });
    root.addEventListener('focusin', onfocusin);
    sync();

    return () => {
      observer.disconnect();
      root.removeEventListener('keydown', onkeydown, { capture: true });
      root.removeEventListener('focusin', onfocusin);
      root.removeAttribute(ROVING_ROOT);
    };
  };
}
