import { describe, expect, test } from 'vite-plus/test';
import { fileName, pageForKey } from '../src/lib/actions.ts';
import { CSS_UNITS, findMatches, safeHref, stepZoom, zoomScale } from '../src/lib/document.ts';

const key = (name: string, init: KeyboardEventInit = {}): KeyboardEvent =>
  new KeyboardEvent('keydown', { key: name, ...init });

const a4 = { width: 595, height: 842 };

describe('zoomScale', () => {
  test('a number is clamped to the supported range', () => {
    expect(zoomScale(2, a4, { width: 800, height: 600 })).toBe(2);
    expect(zoomScale(10, a4, { width: 800, height: 600 })).toBe(4);
    expect(zoomScale(0.01, a4, { width: 800, height: 600 })).toBe(0.25);
  });

  test('page-width fills the width, page-fit the smaller side, auto never above 100%', () => {
    const view = { width: 1032, height: 600 };
    const width = (1032 - 32) / (595 * CSS_UNITS);
    expect(zoomScale('page-width', a4, view)).toBeCloseTo(width);
    expect(zoomScale('page-fit', a4, view)).toBeCloseTo((600 - 32) / (842 * CSS_UNITS));
    expect(zoomScale('auto', a4, { width: 4000, height: 600 })).toBe(1);
  });

  test('a view not measured yet falls back to 100%', () => {
    expect(zoomScale('page-width', a4, { width: 0, height: 0 })).toBe(1);
  });
});

test('stepZoom moves to the next step either way, from between steps too', () => {
  expect(stepZoom(1, 1)).toBe(1.25);
  expect(stepZoom(1, -1)).toBe(0.75);
  expect(stepZoom(1.1, 1)).toBe(1.25);
  expect(stepZoom(1.1, -1)).toBe(1);
  expect(stepZoom(4, 1)).toBe(4);
  expect(stepZoom(0.3, -1)).toBe(0.3);
});

test('findMatches is case-insensitive, finds repeats in one item and skips blank queries', () => {
  const pages = [['Garlic and garlic'], [], ['wild GARLIC']];
  expect(findMatches(pages, ' garlic ')).toEqual([
    { page: 1, item: 0, start: 0, length: 6 },
    { page: 1, item: 0, start: 11, length: 6 },
    { page: 3, item: 0, start: 5, length: 6 },
  ]);
  expect(findMatches(pages, '   ')).toEqual([]);
  expect(findMatches([['aaaa']], 'aa')).toHaveLength(2);
});

test('fileName prefers the file, then the URL, then the title', () => {
  expect(fileName(new File([], 'plan.pdf'), 'Title')).toBe('plan.pdf');
  expect(fileName('https://x.test/docs/my%20plan.pdf?v=2#p3', 'Title')).toBe('my plan.pdf');
  expect(fileName('https://x.test/download?id=4', ' Garden plan ')).toBe('Garden plan.pdf');
  expect(fileName(new ArrayBuffer(0), undefined)).toBe('document.pdf');
});

test('pageForKey moves with N/J and P/K, stays in range and ignores modified keys', () => {
  expect(pageForKey(key('n'), 1, 3)).toBe(2);
  expect(pageForKey(key('K'), 2, 3)).toBe(1);
  expect(pageForKey(key('p'), 1, 3)).toBe(1);
  expect(pageForKey(key('j'), 3, 3)).toBe(3);
  expect(pageForKey(key('n', { ctrlKey: true }), 1, 3)).toBeUndefined();
  expect(pageForKey(key('x'), 1, 3)).toBeUndefined();
});

test('safeHref keeps web, mail and phone links and drops every other scheme', () => {
  expect(safeHref('https://example.com/a b')).toBe('https://example.com/a%20b');
  expect(safeHref('mailto:a@example.com')).toBe('mailto:a@example.com');
  expect(safeHref(' JavaScript:alert(1)')).toBeUndefined();
  expect(safeHref('file:///etc/passwd')).toBeUndefined();
  expect(safeHref('/relative')).toBeUndefined();
  expect(safeHref(undefined)).toBeUndefined();
});
