/**
 * `createTipStore` as a template sees it: a `$derived` reading a tip must
 * follow `dismiss` and `resetAll`, and the first read (which loads from
 * storage) must not write reactive state. Runes need the `.svelte.test.ts`
 * extension.
 */

import { flushSync } from 'svelte';
import { expect, test } from 'vite-plus/test';
import { createTipStore, memoryTipStorage } from '../../src/lib/tips/tip-store.svelte.ts';

test('a derived read follows dismiss and resetAll', () => {
  const store = createTipStore({ storage: memoryTipStorage() });
  store.register({ id: 'welcome', title: 'Welcome' });
  const seen: boolean[] = [];

  const stop = $effect.root(() => {
    const showing = $derived(store.shouldDisplay('welcome'));
    $effect(() => {
      seen.push(showing);
    });
  });
  flushSync();
  store.dismiss('welcome');
  flushSync();
  store.resetAll();
  flushSync();
  stop();

  expect(seen).toEqual([true, false, true]);
});

test('reading a stored tip inside a derived does not write reactive state', () => {
  const storage = memoryTipStorage();
  storage.setItem(
    'tips:welcome',
    JSON.stringify({ id: 'welcome', status: 'dismissed', displayCount: 1 }),
  );
  const store = createTipStore({ storage });
  store.register({ id: 'welcome', title: 'Welcome' });
  let status = '';

  const stop = $effect.root(() => {
    const state = $derived(store.getState('welcome'));
    $effect(() => {
      status = state.status;
    });
  });
  flushSync();
  stop();

  expect(status).toBe('dismissed');
});
