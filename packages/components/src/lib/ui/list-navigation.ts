/**
 * Arrow-key arithmetic for a one-dimensional list: which keys move it, given
 * its orientation and the reading direction, and which index a key lands on.
 * Pure, so every hand-rolled list shares one set of rules for RTL, Home/End,
 * wrapping and disabled items.
 */

import type { Direction } from '../context.svelte.ts';

/** Which arrows a list answers: Left/Right, Up/Down, or both pairs. */
export type ListOrientation = 'horizontal' | 'vertical' | 'both';

/**
 * What happens past either end: `none` stays put, `wrap` goes round, and
 * `escape` returns `-1` (nothing active), so a combobox highlight clears
 * before it re-enters at the other end.
 */
export type ListLoop = 'none' | 'wrap' | 'escape';

/** The keys that move to the next and to the previous item. */
export interface ArrowKeys {
  readonly next: readonly string[];
  readonly previous: readonly string[];
}

/** The keys that step a list. In RTL a horizontal list's next item is on the left. */
export function arrowKeys(orientation: ListOrientation, dir: Direction = 'ltr'): ArrowKeys {
  const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  const next: string[] = [];
  const previous: string[] = [];
  if (orientation !== 'vertical') {
    next.push(forward);
    previous.push(back);
  }
  if (orientation !== 'horizontal') {
    next.push('ArrowDown');
    previous.push('ArrowUp');
  }
  return { next, previous };
}

/** A list to move through. */
export interface ListState {
  /** The active index, or `-1` for none. */
  readonly index: number;
  /** How many items there are, disabled ones included. */
  readonly count: number;
  /**
   * What happens past either end.
   * @defaultValue `'none'`
   */
  readonly loop?: ListLoop | undefined;
  /** Whether an item can be landed on; omitted, every item can. */
  readonly available?: ((index: number) => boolean) | undefined;
}

const firstFrom = (
  start: number,
  delta: 1 | -1,
  count: number,
  available: (index: number) => boolean,
): number => {
  for (let index = start; index >= 0 && index < count; index += delta) {
    if (available(index)) return index;
  }
  return -1;
};

/**
 * The index one step from `state.index` in `delta`'s direction, skipping
 * unavailable items. From `-1`, next lands on the first item and previous on
 * the last (on the first, with `loop: 'none'`). Returns `state.index` when
 * nothing is available that way and the loop mode keeps it there.
 */
export function step(state: ListState, delta: 1 | -1): number {
  const { index, count, loop = 'none', available = () => true } = state;
  if (count <= 0) return -1;
  if (index < 0) {
    const fromEnd = delta === -1 && loop !== 'none';
    return fromEnd ? firstFrom(count - 1, -1, count, available) : firstFrom(0, 1, count, available);
  }
  const found = firstFrom(index + delta, delta, count, available);
  if (found !== -1) return found;
  if (loop === 'escape') return -1;
  if (loop === 'wrap') {
    const wrapped = firstFrom(delta === 1 ? 0 : count - 1, delta, count, available);
    return wrapped === -1 ? index : wrapped;
  }
  return index;
}

/**
 * Where `key` takes the list, or `undefined` when it isn't a navigation key
 * for this orientation. Home and End go to the first and last available item.
 */
export function target(
  key: string,
  state: ListState & {
    readonly orientation: ListOrientation;
    readonly dir?: Direction | undefined;
  },
): number | undefined {
  const { count, available = () => true } = state;
  if (key === 'Home') return firstFrom(0, 1, count, available);
  if (key === 'End') return firstFrom(count - 1, -1, count, available);
  const keys = arrowKeys(state.orientation, state.dir);
  if (keys.next.includes(key)) return step(state, 1);
  if (keys.previous.includes(key)) return step(state, -1);
  return undefined;
}

/** How {@link itemFor} moves through a list of elements. */
export interface ItemNavigation<T extends Element> {
  readonly orientation: ListOrientation;
  readonly dir?: Direction | undefined;
  /** @defaultValue `'none'` */
  readonly loop?: Exclude<ListLoop, 'escape'> | undefined;
  /** Whether focus can land on an item; omitted, every item can. */
  readonly available?: ((item: T) => boolean) | undefined;
}

/**
 * The item an unmodified navigation key on one of `items` moves focus to,
 * or `undefined` when the key isn't one or the event didn't come from an item.
 */
export function itemFor<T extends Element>(
  event: KeyboardEvent,
  items: readonly T[],
  { available, ...navigation }: ItemNavigation<T>,
): T | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return undefined;
  const index = items.findIndex((item) => item === event.target);
  if (index < 0) return undefined;
  const isAvailable = (at: number): boolean => {
    const item = items[at];
    return item !== undefined && (available?.(item) ?? true);
  };
  const next = target(event.key, {
    ...navigation,
    index,
    count: items.length,
    available: isAvailable,
  });
  return next === undefined ? undefined : items[next];
}

/**
 * A capture-phase keydown for a roving-focus root: an arrow with Alt, Ctrl,
 * Meta or Shift belongs to the browser or the app, so it is stopped before
 * bits-ui's item handler moves focus.
 */
export function ignoreModifiedArrows(event: KeyboardEvent): void {
  const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
  if (modified && event.key.startsWith('Arrow')) event.stopPropagation();
}
