/**
 * A filterable `DropdownMenu`'s query, shared with the item parts inside it.
 * Each item registers its element; the menu counts the matches for its
 * empty message, and each item hides itself (and leaves bits-ui's roving
 * focus, which skips `data-disabled` items) when it doesn't match.
 *
 * Internal: not re-exported from the `ui` barrel.
 *
 * @module
 */

import type { SvelteSet } from 'svelte/reactivity';
import { typedContext } from '../../typed-context.ts';

/** What a filterable menu shares with its items. */
export interface MenuFilter {
  /** The trimmed, lower-cased query; `''` when nothing is typed. */
  readonly query: string;
  /** The registered item elements. */
  readonly items: SvelteSet<HTMLElement>;
}

const [getFilter, setFilter] = typedContext<MenuFilter | undefined>();

/** Whether an element's text contains the query. An empty query matches everything. */
export function matches(element: HTMLElement, query: string): boolean {
  return query === '' || (element.textContent ?? '').toLocaleLowerCase().includes(query);
}

/** Share a filter with the items inside, or `undefined` to stop one reaching them. */
export function setMenuFilter(filter: MenuFilter | undefined): void {
  setFilter(filter);
}

/**
 * An item's view of the filter: attach `register` to its element, then read
 * `hidden`. Outside a filterable menu, `hidden` is always `false`.
 */
export class FilteredItem {
  #filter = getFilter();
  #element = $state.raw<HTMLElement | null>(null);

  /** The item doesn't match the current query. */
  readonly hidden = $derived(
    this.#filter !== undefined &&
      this.#element !== null &&
      !matches(this.#element, this.#filter.query),
  );

  /** Attach to the item's `<li>`. */
  readonly register = (element: HTMLElement): (() => void) => {
    this.#element = element;
    this.#filter?.items.add(element);
    return () => {
      this.#filter?.items.delete(element);
      this.#element = null;
    };
  };
}

/** Whether a filter is in effect: something is typed into a filterable menu. */
export function filtering(): () => boolean {
  const filter = getFilter();
  return () => filter !== undefined && filter.query !== '';
}

/** A group's view: hidden while filtering when none of its items match. */
export class FilteredGroup {
  #filter = getFilter();
  #element = $state.raw<HTMLElement | null>(null);

  readonly hidden = $derived.by(() => {
    const filter = this.#filter;
    const group = this.#element;
    if (filter === undefined || group === null || filter.query === '') return false;
    return ![...filter.items].some((item) => group.contains(item) && matches(item, filter.query));
  });

  readonly register = (element: HTMLElement): (() => void) => {
    this.#element = element;
    return () => {
      this.#element = null;
    };
  };
}
