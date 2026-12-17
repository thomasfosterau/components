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

test('a locale list folds like the same locale as a string', () => {
  expect(foldText('I', ['tr'])).toBe(foldText('I', 'tr'));
});

test('a filter reused across queries and labels gives the same answers as a fresh one', () => {
  const labels = ['École', 'Istanbul', 'İzmir', 'Primrose path', 'Rosa canina'];
  const queries = ['e', 'ec', 'i', 'iz', 'pat', 'rose', '', 'rosa c'];
  for (const mode of ['contains', 'wordStart'] as const) {
    const reused = createTextFilter(mode, 'tr');
    for (const query of queries) {
      for (const label of labels) {
        expect(reused(label, query), `${mode} ${label} ${query}`).toBe(
          createTextFilter(mode, 'tr')(label, query),
        );
      }
    }
  }
});
