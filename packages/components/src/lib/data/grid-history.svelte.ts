/**
 * An editing grid's undo history as state: the pure `withStep` / `travel` /
 * `withoutStep` / `historyFor` over one reactive value.
 *
 * @module
 */

import {
  emptyEditHistory,
  historyFor,
  travel,
  withoutStep,
  withStep,
  type EditHistory,
  type EditStep,
} from './grid-edit.ts';

export class GridHistory<T> {
  #history = $state.raw<EditHistory<T>>(emptyEditHistory());

  /** Record `step` as the newest undo, clearing the redo side. */
  record(step: EditStep<T>): void {
    this.#history = withStep(this.#history, step);
  }

  /**
   * Remove `step`, as when its save is rejected; `restore` puts it back on
   * one side instead, as when a replay of it is rejected.
   */
  drop(step: EditStep<T>, restore?: keyof EditHistory<T>): void {
    this.#history = withoutStep(this.#history, step, restore);
  }

  /** Move one step back (`'undo'`) or forward (`'redo'`); the step to replay, or `undefined` at the end. */
  travel(direction: 'undo' | 'redo'): EditStep<T> | undefined {
    const moved = travel(this.#history, direction);
    if (moved !== undefined) this.#history = moved.history;
    return moved?.step;
  }

  /** Forget everything once a step names a row not in `rowKeys`: replaced rows invalidate the history. */
  keepRows(rowKeys: ReadonlySet<string>): void {
    this.#history = historyFor(this.#history, rowKeys);
  }
}
