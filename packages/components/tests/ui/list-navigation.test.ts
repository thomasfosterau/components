/** The shared arrow-key arithmetic, tested without a component. */

import { expect, test } from 'vite-plus/test';
import { arrowKeys, itemFor, step, target } from '../../src/lib/ui/list-navigation.ts';

test('arrowKeys names the keys for each orientation, swapping Left and Right in RTL', () => {
  expect(arrowKeys('vertical')).toEqual({ next: ['ArrowDown'], previous: ['ArrowUp'] });
  expect(arrowKeys('horizontal', 'ltr')).toEqual({ next: ['ArrowRight'], previous: ['ArrowLeft'] });
  expect(arrowKeys('horizontal', 'rtl')).toEqual({ next: ['ArrowLeft'], previous: ['ArrowRight'] });
  expect(arrowKeys('both', 'rtl')).toEqual({
    next: ['ArrowLeft', 'ArrowDown'],
    previous: ['ArrowRight', 'ArrowUp'],
  });
});

test('none stops at either end', () => {
  expect(step({ index: 4, count: 5 }, 1)).toBe(4);
  expect(step({ index: 0, count: 5 }, -1)).toBe(0);
});

test('wrap goes round, escape leaves nothing active', () => {
  expect(step({ index: 4, count: 5, loop: 'wrap' }, 1)).toBe(0);
  expect(step({ index: 0, count: 5, loop: 'wrap' }, -1)).toBe(4);
  expect(step({ index: 4, count: 5, loop: 'escape' }, 1)).toBe(-1);
  expect(step({ index: 0, count: 5, loop: 'escape' }, -1)).toBe(-1);
});

test('from nothing active, next enters at the start and previous at the end', () => {
  expect(step({ index: -1, count: 5, loop: 'escape' }, 1)).toBe(0);
  expect(step({ index: -1, count: 5, loop: 'escape' }, -1)).toBe(4);
  expect(step({ index: -1, count: 5, loop: 'none' }, -1)).toBe(0);
});

/** Items 2 and 4 are disabled. */
const available = (index: number): boolean => index !== 2 && index !== 4;

test('unavailable items are skipped, and an empty way keeps the index', () => {
  expect(step({ index: 1, count: 5, available }, 1)).toBe(3);
  expect(step({ index: 3, count: 5, available }, 1)).toBe(3);
  expect(step({ index: 3, count: 5, loop: 'wrap', available }, 1)).toBe(0);
  expect(step({ index: 0, count: 3, available: () => false }, 1)).toBe(0);
  expect(step({ index: -1, count: 0 }, 1)).toBe(-1);
});

test('target follows the orientation and direction, and Home/End skip unavailable items', () => {
  const list = { index: 2, count: 5, available: (index: number) => index !== 0 && index !== 4 };
  expect(target('ArrowLeft', { ...list, orientation: 'horizontal', dir: 'rtl' })).toBe(3);
  expect(target('ArrowLeft', { ...list, orientation: 'horizontal' })).toBe(1);
  expect(target('ArrowDown', { ...list, orientation: 'horizontal' })).toBeUndefined();
  expect(target('Home', { ...list, orientation: 'vertical' })).toBe(1);
  expect(target('End', { ...list, orientation: 'vertical' })).toBe(3);
  expect(target('x', { ...list, orientation: 'both' })).toBeUndefined();
});

/** A keydown whose target is `on`, without dispatching it. */
const press = (key: string, on: Element, init: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { key, ...init });
  Object.defineProperty(event, 'target', { value: on });
  return event;
};

test('itemFor finds the element a key moves to, and ignores modified keys and strangers', () => {
  const items = ['a', 'b', 'c'].map((id) =>
    Object.assign(document.createElement('button'), { id }),
  );
  items[1]!.disabled = true;
  const options = {
    orientation: 'vertical' as const,
    available: (item: HTMLButtonElement) => !item.disabled,
  };
  expect(itemFor(press('ArrowDown', items[0]!), items, options)).toBe(items[2]);
  expect(itemFor(press('ArrowDown', items[2]!), items, { ...options, loop: 'wrap' })).toBe(
    items[0],
  );
  expect(
    itemFor(press('ArrowDown', items[0]!, { shiftKey: true }), items, options),
  ).toBeUndefined();
  expect(itemFor(press('ArrowDown', document.body), items, options)).toBeUndefined();
  expect(itemFor(press('a', items[0]!), items, options)).toBeUndefined();
});
