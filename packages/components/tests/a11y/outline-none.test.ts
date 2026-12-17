/**
 * Tailwind 4's `outline-none` is `outline-style: none`, which also hides the
 * outline in forced-colours mode; `outline-hidden` keeps it there. A focus
 * target uses `outline-hidden`. The allowed sites draw focus on a child.
 */

import { expect, test } from 'vite-plus/test';

const sources = import.meta.glob<string>('../../src/lib/**/*.svelte', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Files whose `outline-none` element shows focus with a child's outline instead. */
const DELEGATED = new Set([
  '../../src/lib/data/TreeView.svelte', // the row draws the treeitem's focus outline
  '../../src/lib/media/ImageCompare.svelte', // the thumb's inner button draws it
]);

test('no component hides a focus outline with outline-none', () => {
  const offenders = Object.entries(sources)
    .filter(([path, source]) => !DELEGATED.has(path) && /\boutline-none\b/.test(source))
    .map(([path]) => path);
  expect(offenders).toEqual([]);
});
