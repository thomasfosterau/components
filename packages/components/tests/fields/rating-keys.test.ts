import { expect, test } from 'vite-plus/test';
import { ratingAtPointer, ratingKeyValue, typedRating } from '../../src/lib/fields/rating-keys.ts';

const scale = { value: 3, max: 5, allowHalf: false, dir: 'ltr' as const };

test('arrows step a star, half a star with allowHalf, and stay within 0 and max', () => {
  expect(ratingKeyValue('ArrowUp', scale)).toBe(4);
  expect(ratingKeyValue('ArrowLeft', scale)).toBe(2);
  expect(ratingKeyValue('ArrowRight', { ...scale, allowHalf: true })).toBe(3.5);
  expect(ratingKeyValue('ArrowRight', { ...scale, value: 5 })).toBe(5);
  expect(ratingKeyValue('ArrowDown', { ...scale, value: 0 })).toBe(0);
});

test('in RTL ← adds and → takes away; Page keys step whole stars; Home and End go to the ends', () => {
  expect(ratingKeyValue('ArrowLeft', { ...scale, dir: 'rtl' })).toBe(4);
  expect(ratingKeyValue('ArrowRight', { ...scale, dir: 'rtl' })).toBe(2);
  expect(ratingKeyValue('PageUp', { ...scale, allowHalf: true })).toBe(4);
  expect(ratingKeyValue('Home', scale)).toBe(0);
  expect(ratingKeyValue('End', scale)).toBe(5);
  expect(ratingKeyValue('a', scale)).toBeUndefined();
});

test('a press in a star’s start half picks the half only with allowHalf', () => {
  expect(ratingAtPointer(2, 0.3, true)).toBe(2.5);
  expect(ratingAtPointer(2, 0.7, true)).toBe(3);
  expect(ratingAtPointer(2, 0.3, false)).toBe(3);
});

test('typed digits: a digit sets that many stars, and with allowHalf "." then "5" adds a half', () => {
  const half = { max: 5, allowHalf: true };
  expect(typedRating('', '3', half)).toEqual({ sequence: '3', value: 3 });
  expect(typedRating('3', '.', half)).toEqual({ sequence: '3.' });
  expect(typedRating('3.', '5', half)).toEqual({ sequence: '', value: 3.5 });
  expect(typedRating('', '9', half)).toEqual({ sequence: '9', value: undefined });
  expect(typedRating('', '3', { max: 5, allowHalf: false })).toEqual({ sequence: '', value: 3 });
  expect(typedRating('', '.', half)).toBeUndefined();
  expect(typedRating('', 'x', half)).toBeUndefined();
});
