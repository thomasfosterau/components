import { describe, expect, test, vi } from 'vite-plus/test';
import { CellSaves } from '../../src/lib/data/grid-saves.svelte.ts';

/** A commit the test settles by hand. */
function deferred(): {
  readonly commit: (signal: AbortSignal) => Promise<void>;
  readonly resolve: () => void;
  readonly reject: (reason: unknown) => void;
  readonly signal: () => AbortSignal | undefined;
} {
  let settle: { resolve: () => void; reject: (reason: unknown) => void } = {
    resolve: () => {},
    reject: () => {},
  };
  let seen: AbortSignal | undefined;
  return {
    commit: (signal) => {
      seen = signal;
      return new Promise<void>((resolve, reject) => {
        settle = { resolve, reject };
      });
    },
    resolve: () => settle.resolve(),
    reject: (reason) => settle.reject(reason),
    signal: () => seen,
  };
}

const throwsAtOnce = (): Promise<void> => {
  throw new Error('sync');
};

describe('CellSaves', () => {
  test('shows the value while the save is in flight, and forgets it once it lands', async () => {
    const saves = new CellSaves();
    const save = deferred();
    const onRejected = vi.fn<(reason: unknown) => void>();
    saves.save('a', 2, save.commit, onRejected);
    expect([saves.isBusy('a'), saves.has('a'), saves.valueOf('a')]).toEqual([true, true, 2]);
    save.resolve();
    await vi.waitFor(() => expect(saves.isBusy('a')).toBe(false));
    expect(saves.has('a')).toBe(false);
    expect(onRejected).not.toHaveBeenCalled();
  });

  test('a rejection reaches onRejected with its reason', async () => {
    const saves = new CellSaves();
    const save = deferred();
    const onRejected = vi.fn<(reason: unknown) => void>();
    saves.save('a', 2, save.commit, onRejected);
    save.reject(new Error('nope'));
    await vi.waitFor(() => expect(onRejected).toHaveBeenCalledWith(new Error('nope')));
    expect(saves.isBusy('a')).toBe(false);
  });

  test('a commit that throws at once counts as a rejection', async () => {
    const saves = new CellSaves();
    const onRejected = vi.fn<(reason: unknown) => void>();
    saves.save('a', 2, throwsAtOnce, onRejected);
    await vi.waitFor(() => expect(onRejected).toHaveBeenCalledWith(new Error('sync')));
    expect(saves.isBusy('a')).toBe(false);
  });

  test('a replaced save is aborted, and its late rejection is ignored', async () => {
    const saves = new CellSaves();
    const first = deferred();
    const second = deferred();
    const onFirstRejected = vi.fn<(reason: unknown) => void>();
    saves.save('a', 1, first.commit, onFirstRejected);
    saves.save('a', 2, second.commit, () => {});
    expect(first.signal()?.aborted).toBe(true);
    first.reject(new Error('late'));
    await Promise.resolve();
    await Promise.resolve();
    expect(onFirstRejected).not.toHaveBeenCalled();
    expect([saves.isBusy('a'), saves.valueOf('a')]).toEqual([true, 2]);
  });

  test('dispose aborts every save in flight', () => {
    const saves = new CellSaves();
    const a = deferred();
    const b = deferred();
    saves.save('a', 1, a.commit, () => {});
    saves.save('b', 1, b.commit, () => {});
    saves.dispose();
    expect([a.signal()?.aborted, b.signal()?.aborted]).toEqual([true, true]);
  });
});
