/**
 * `'cell'` mode's saves, per cell: the value shown while a save is in
 * flight, whether it is busy, its abort signal, and why the last save or
 * paste was refused. One API keeps the four in step.
 *
 * @module
 */

import { SvelteMap, SvelteSet } from 'svelte/reactivity';

export class CellSaves {
  /** Committed values whose save is in flight, by cell key. */
  readonly #pending = new SvelteMap<string, unknown>();
  readonly #busy = new SvelteSet<string>();
  /** Why a cell's last save or paste was refused. */
  readonly errors = new SvelteMap<string, string>();
  // oxlint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping that nothing renders or derives from.
  readonly #controllers = new Map<string, AbortController>();

  /** Whether a save of `key` is in flight. */
  isBusy(key: string): boolean {
    return this.#busy.has(key);
  }

  /** Whether `key` shows a value whose save is in flight. */
  has(key: string): boolean {
    return this.#pending.has(key);
  }

  /** The value `key` shows while its save is in flight. */
  valueOf(key: string): unknown {
    return this.#pending.get(key);
  }

  /** Abort `key`'s save, if any, and forget it. */
  cancel(key: string): void {
    this.#controllers.get(key)?.abort();
    this.#forget(key);
  }

  /**
   * Show `value` in `key` at once and run `commit`, replacing any save of
   * `key` in flight. `onRejected` gets the reason when `commit` rejects,
   * unless the save was replaced or cancelled first.
   */
  save(
    key: string,
    value: unknown,
    commit: (signal: AbortSignal) => Promise<void>,
    onRejected: (reason: unknown) => void,
  ): void {
    this.cancel(key);
    const controller = new AbortController();
    this.#controllers.set(key, controller);
    this.#pending.set(key, value);
    this.#busy.add(key);
    void this.#run(key, controller, commit, onRejected);
  }

  /** Abort every save in flight; for the grid's teardown. */
  dispose(): void {
    for (const controller of this.#controllers.values()) controller.abort();
  }

  /** Awaited rather than chained, so a `commit` that throws before its first await is a rejection too. */
  async #run(
    key: string,
    controller: AbortController,
    commit: (signal: AbortSignal) => Promise<void>,
    onRejected: (reason: unknown) => void,
  ): Promise<void> {
    try {
      await commit(controller.signal);
    } catch (reason) {
      if (this.#settle(key, controller)) onRejected(reason);
      return;
    }
    this.#settle(key, controller);
  }

  /** Forget a settled save; `false` when it was replaced or cancelled meanwhile. */
  #settle(key: string, controller: AbortController): boolean {
    if (controller.signal.aborted) return false;
    this.#forget(key);
    return true;
  }

  #forget(key: string): void {
    this.#controllers.delete(key);
    this.#pending.delete(key);
    this.#busy.delete(key);
  }
}
