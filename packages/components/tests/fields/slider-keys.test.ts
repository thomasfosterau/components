import { expect, test } from 'vite-plus/test';
import {
  largeKeyDirection,
  largeMove,
  pageStep,
  settleThumbs,
} from '../../src/lib/fields/slider-keys.ts';

test('a page is a tenth of the scale, in whole steps', () => {
  expect(pageStep(50, 1, { min: 0, max: 100, step: 1 })).toBe(60);
  expect(pageStep(50, -1, { min: 0, max: 100, step: 3 })).toBe(41);
});

test('a page is never less than one step', () => {
  expect(pageStep(2, 1, { min: 0, max: 10, step: 5 })).toBe(7);
});

test('with snap points a page moves a tenth of the points, at least one', () => {
  const step = [0, 5, 10, 50];
  expect(pageStep(5, 1, { min: 0, max: 50, step })).toBe(10);
  expect(pageStep(7, -1, { min: 0, max: 50, step })).toBe(0);
  expect(pageStep(50, 1, { min: 0, max: 50, step })).toBe(50);
});

const scale = { min: 0, max: 100, step: 1 };

test('a large move is largeStep snapped to the step grid, else a page', () => {
  expect(largeMove(50, 1, { min: 0, max: 100, step: 5 }, 12)).toBe(60);
  expect(largeMove(50, -1, scale, undefined)).toBe(40);
});

test('swap takes the crossed values bits-ui hands over, unless thumbs end up too close', () => {
  expect(settleThumbs([20, 60], [60, 70], 0, scale, 'swap')).toEqual([60, 70]);
  expect(settleThumbs([20, 60], [58, 60], 5, scale, 'swap')).toEqual([20, 60]);
});

test('none stops the moved thumb its gap short of its neighbour, or at the ends', () => {
  expect(settleThumbs([20, 60], [75, 60], 0, scale, 'none')).toEqual([60, 60]);
  expect(settleThumbs([20, 60], [75, 60], 10, scale, 'none')).toEqual([50, 60]);
  expect(settleThumbs([20, 60], [20, 10], 0, scale, 'none')).toEqual([20, 20]);
  expect(settleThumbs([20, 60], [-5, 60], 0, scale, 'none')).toEqual([0, 60]);
});

test('push moves the neighbours along, and stops when they reach the end', () => {
  expect(settleThumbs([20, 40, 60], [50, 40, 60], 5, scale, 'push')).toEqual([50, 55, 60]);
  expect(settleThumbs([20, 40, 60], [20, 40, 10], 5, scale, 'push')).toEqual([0, 5, 10]);
  expect(settleThumbs([20, 40, 60], [99, 40, 60], 5, scale, 'push')).toEqual([90, 95, 100]);
});

test('Page keys always make a large move, arrows only with Shift, and RTL mirrors Left and Right', () => {
  expect(largeKeyDirection({ key: 'PageUp', shiftKey: false }, false)).toBe(1);
  expect(largeKeyDirection({ key: 'ArrowRight', shiftKey: false }, false)).toBeUndefined();
  expect(largeKeyDirection({ key: 'ArrowRight', shiftKey: true }, false)).toBe(1);
  expect(largeKeyDirection({ key: 'ArrowRight', shiftKey: true }, true)).toBe(-1);
  expect(largeKeyDirection({ key: 'ArrowUp', shiftKey: true }, true)).toBe(1);
  expect(largeKeyDirection({ key: 'Home', shiftKey: true }, false)).toBeUndefined();
});
