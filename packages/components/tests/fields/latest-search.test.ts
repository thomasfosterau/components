import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LatestSearch } from '../../src/lib/fields/latest-search.svelte.ts';

describe('LatestSearch', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is pending from the keystroke, through the debounce, until the search settles', async () => {
    const search = new LatestSearch<string>(
      () => async (query) => [query],
      () => 100,
    );
    search.schedule('a');
    expect(search.pending).toBe(true);
    await vi.advanceTimersByTimeAsync(100);
    expect(search.pending).toBe(false);
    expect(search.results).toEqual(['a']);
  });

  it('is not left pending when there is no search to run', async () => {
    const search = new LatestSearch<string>(
      () => undefined,
      () => 100,
    );
    search.schedule('a');
    await vi.advanceTimersByTimeAsync(100);
    expect(search.pending).toBe(false);
  });

  it('clears a previous error', async () => {
    const search = new LatestSearch<string>(
      () => async () => {
        throw new Error('offline');
      },
      () => 0,
    );
    search.schedule('a');
    await vi.advanceTimersByTimeAsync(0);
    expect(search.error).toBe('offline');
    search.clear();
    expect(search.error).toBeUndefined();
  });
});
