import { expect, test } from 'vite-plus/test';
import { createTypeahead, isPrintable, typeaheadMatch } from '../../src/lib/fields/typeahead.ts';

const labels = ['Apple', 'Apricot', 'Banana', 'Avocado'];
const all = (): boolean => true;

/** A clock that moves `step` ms each time it is read. */
const ticking = (step: number): (() => number) => {
  let time = 0;
  return () => (time += step);
};

test('a repeated letter cycles through the matches after the current one', () => {
  const typeahead = createTypeahead(ticking(1000));
  expect(typeahead('a', labels, all, 0)).toBe(1);
  expect(typeahead('a', labels, all, 1)).toBe(3);
  expect(typeahead('a', labels, all, 3)).toBe(0);
});

test('letters typed quickly build one query, and disabled entries are skipped', () => {
  const typeahead = createTypeahead(ticking(100));
  expect(typeahead('a', labels, (index) => index !== 1, 0)).toBe(3);
  expect(typeahead('p', labels, all, 3)).toBe(0);
  expect(typeahead('x', labels, all, 0)).toBeUndefined();
});

test('a doubled letter keeps cycling, unless a label starts with it doubled', () => {
  const names = ['Adam', 'Abe', 'Aaron', 'Alma'];
  expect(typeaheadMatch('aa', names, all, 1)).toBe(2);
  expect(typeaheadMatch('aa', ['Adam', 'Abe', 'Alma'], all, 1)).toBe(2);
  expect(typeaheadMatch('aaa', ['Adam', 'Abe', 'Alma'], all, 2)).toBe(0);
});

test('a key that matches nothing clears the query, so the next starts afresh', () => {
  const typeahead = createTypeahead(ticking(100));
  expect(typeahead('b', labels, all, 0)).toBe(2);
  expect(typeahead('x', labels, all, 2)).toBeUndefined();
  expect(typeahead('a', labels, all, 2)).toBe(3);
});

test('a space stays in the query, so multi-word labels match', () => {
  const cities = ['Newark', 'New York', 'Nice'];
  const typeahead = createTypeahead(ticking(100));
  for (const key of 'new') typeahead(key, cities, all, 2);
  expect(typeahead(' ', cities, all, 0)).toBe(1);
  expect(typeahead('y', cities, all, 1)).toBe(1);
});

test('a space never starts a query, and typing() reports one under way', () => {
  let time = 0;
  const typeahead = createTypeahead(() => time);
  expect(typeahead(' ', labels, all, 0)).toBeUndefined();
  expect(typeahead.typing()).toBe(false);
  typeahead('b', labels, all, 0);
  time = 400;
  expect(typeahead.typing()).toBe(true);
  time = 1000;
  expect(typeahead.typing()).toBe(false);
});

test('isPrintable ignores composition and Alt, Ctrl or Meta chords', () => {
  const event = { key: 'a', altKey: false, ctrlKey: false, metaKey: false, isComposing: false };
  expect(isPrintable(event)).toBe(true);
  expect(isPrintable({ ...event, key: '🌹' })).toBe(true);
  expect(isPrintable({ ...event, key: 'Enter' })).toBe(false);
  expect(isPrintable({ ...event, ctrlKey: true })).toBe(false);
  expect(isPrintable({ ...event, altKey: true })).toBe(false);
  expect(isPrintable({ ...event, isComposing: true })).toBe(false);
});
