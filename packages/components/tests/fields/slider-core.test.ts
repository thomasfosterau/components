import { expect, test } from 'vite-plus/test';
import {
  keyValue,
  nearestThumb,
  percentOf,
  snap,
  valueAt,
} from '../../src/lib/fields/slider-core.ts';

const scale = { min: 0, max: 10, step: 0.1 };

/** A key press as `keyValue` reads it. */
const press = (key: string, shiftKey = false) => ({ key, shiftKey });

test('snap lands on the step grid without float drift, and on the nearest snap point', () => {
  expect(snap(0.1 + 0.2, scale)).toBe(0.3);
  expect(snap(12, scale)).toBe(10);
  expect(snap(6, { min: 0, max: 10, step: [0, 5, 10] })).toBe(5);
});

test('valueAt reads a fraction of the track, mirrored on a horizontal RTL track only', () => {
  const whole = { min: 0, max: 100, step: 1 };
  expect(valueAt(0.25, whole, { vertical: false, dir: 'ltr' })).toBe(25);
  expect(valueAt(0.25, whole, { vertical: false, dir: 'rtl' })).toBe(75);
  expect(valueAt(0.25, whole, { vertical: true, dir: 'rtl' })).toBe(25);
  expect(percentOf(25, whole)).toBe(25);
});

test('a press picks up the nearest thumb, and on a tie the one that can move that way', () => {
  expect(nearestThumb([20, 80], 30)).toBe(0);
  expect(nearestThumb([20, 80], 70)).toBe(1);
  expect(nearestThumb([50, 50], 60)).toBe(1);
  expect(nearestThumb([50, 50], 40)).toBe(0);
});

test('snap keeps the decimals of a step or min written in exponent form', () => {
  expect(snap(3e-7, { min: 0, max: 1e-5, step: 1e-7 })).toBe(3e-7);
  expect(snap(1.1e-6, { min: 0, max: 1e-5, step: 5e-7 })).toBe(1e-6);
  expect(snap(3.1e-7, { min: 1e-7, max: 1e-5, step: 1e-7 })).toBe(3e-7);
});

test('keys: arrows step (mirrored in RTL), snap points step one point, Home and End go to the ends', () => {
  const whole = { min: 0, max: 100, step: 5 };
  expect(keyValue(press('ArrowRight'), 50, whole, { mirrored: false })).toBe(55);
  expect(keyValue(press('ArrowRight'), 50, whole, { mirrored: true })).toBe(45);
  expect(keyValue(press('ArrowUp'), 50, whole, { mirrored: true })).toBe(55);
  expect(keyValue(press('ArrowRight', true), 50, whole, { mirrored: false, largeStep: 20 })).toBe(
    70,
  );
  expect(keyValue(press('Home'), 50, whole, { mirrored: false })).toBe(0);
  expect(
    keyValue(press('ArrowUp'), 5, { min: 0, max: 10, step: [0, 5, 10] }, { mirrored: false }),
  ).toBe(10);
  expect(keyValue(press('a'), 50, whole, { mirrored: false })).toBeUndefined();
});
