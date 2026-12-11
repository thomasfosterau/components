import { expect, test } from 'vite-plus/test';
import { createTextFilter, foldText } from '../../src/lib/fields/text-filter.ts';

test('foldText drops case and accents, by the locale', () => {
  expect(foldText('Crème Brûlée')).toBe('creme brulee');
  expect(foldText('I', 'tr')).toBe('ı');
});

test('contains matches anywhere; wordStart only where a word begins', () => {
  const contains = createTextFilter('contains');
  const wordStart = createTextFilter('wordStart');

  expect(contains('Primrose path', 'rose')).toBe(true);
  expect(wordStart('Primrose path', 'rose')).toBe(false);
  expect(wordStart('Primrose path', 'pat')).toBe(true);
  expect(wordStart('Rosa canina', 'rosa can')).toBe(true);
  expect(wordStart('anything', '  ')).toBe(true);
});
