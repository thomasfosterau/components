import { expect, test } from 'vite-plus/test';
import { onTheWay } from '../../src/lib/ui/hover-intent.ts';

// A panel 100 px below the point the pointer left from, wider on both sides.
const panel = new DOMRect(0, 100, 200, 80);
const from = { x: 100, y: 0 };

test.each([
  ['straight down the gap', { x: 100, y: 50 }, true],
  ['slanting towards the panel’s corner', { x: 60, y: 45 }, true],
  ['inside the panel', { x: 10, y: 150 }, true],
  ['not moved', from, true],
  ['sideways, past the slant to the corner', { x: 180, y: 10 }, false],
  ['away from the panel', { x: 100, y: -20 }, false],
  ['past the panel', { x: 100, y: 200 }, false],
])('%s', (_, point, expected) => {
  expect(onTheWay(point, from, panel)).toBe(expected);
});
