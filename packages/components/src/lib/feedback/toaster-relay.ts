/**
 * A toaster that code outside the component tree can post to: a sync
 * service, a connection monitor, a module-level store. A `<Toaster>` given it
 * as `relay` passes its toasts on; until one is mounted they wait in order.
 *
 * @module
 */

import type { NewToast, ToastOutcome, ToastPromiseStates, ToasterApi } from './toaster.ts';

/** A `ToasterApi` that works anywhere, plus the seam a `<Toaster>` plugs into. */
export interface ToasterRelay extends ToasterApi {
  /**
   * Hand the relay to a mounted toaster: toasts posted before now are shown
   * in order, and later ones go straight through. Returns the function that
   * disconnects it. Called by `<Toaster relay={…}>`; a second connection
   * replaces the first.
   */
  connect(api: ToasterApi): () => void;
}

/** A toast posted before any `<Toaster>` was connected. */
interface Waiting {
  /** Shows it on a connected toaster, returning that toaster's id. */
  readonly show: (api: ToasterApi) => number;
  /** Changes made while it waited, replayed once it shows. */
  readonly edits: ((api: ToasterApi, id: number) => void)[];
}

/**
 * Create a toaster for code outside components. Export it from a module,
 * pass it to the root layout's `<Toaster relay={toaster}>`, and post to it
 * from anywhere; `getToaster()` below that `<Toaster>` reaches the same region.
 */
export function createToaster(): ToasterRelay {
  let target: ToasterApi | undefined;
  let nextId = 1;
  const waiting = new Map<number, Waiting>();
  /** Relay id to the connected toaster's id, for toasts that have shown. */
  const shown = new Map<number, { api: ToasterApi; id: number }>();
  const settlers = new Map<number, (outcome: ToastOutcome) => void>();
  const results = new Map<number, Promise<ToastOutcome>>();

  const show = (id: number, entry: Waiting, api: ToasterApi): void => {
    const targetId = entry.show(api);
    for (const edit of entry.edits) edit(api, targetId);
    shown.set(id, { api, id: targetId });
    const settle = settlers.get(id);
    settlers.delete(id);
    void api.result(targetId).then((outcome) => settle?.(outcome));
  };

  const post = (start: (api: ToasterApi) => number): number => {
    const id = nextId++;
    results.set(
      id,
      new Promise<ToastOutcome>((resolve) => {
        settlers.set(id, resolve);
      }),
    );
    const entry: Waiting = { show: start, edits: [] };
    if (target === undefined) waiting.set(id, entry);
    else show(id, entry, target);
    return id;
  };

  return {
    connect(api) {
      target = api;
      for (const [id, entry] of waiting) show(id, entry, api);
      waiting.clear();
      return () => {
        if (target === api) target = undefined;
      };
    },
    add(toast: NewToast, durationMs?: number) {
      return post((api) => api.add(toast, durationMs));
    },
    promise<T>(work: Promise<T>, toasts: ToastPromiseStates<T>) {
      return post((api) => api.promise(work, toasts));
    },
    update(id, changes, durationMs) {
      const entry = waiting.get(id);
      if (entry !== undefined) {
        entry.edits.push((api, targetId) => api.update(targetId, changes, durationMs));
        return true;
      }
      const at = shown.get(id);
      return at !== undefined && at.api === target && at.api.update(at.id, changes, durationMs);
    },
    dismiss(id) {
      if (waiting.delete(id)) {
        settlers.get(id)?.('dismissed');
        settlers.delete(id);
        return;
      }
      const at = shown.get(id);
      if (at !== undefined && at.api === target) at.api.dismiss(at.id);
    },
    result(id) {
      return (
        results.get(id) ??
        Promise.reject(new Error(`No toast with id ${id} was posted to this toaster`))
      );
    },
  };
}
