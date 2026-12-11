/**
 * The tip store: which tips exist, which have been seen, and whether one may
 * show right now.
 *
 * This is a plain object with `$state` inside it, so a tip re-renders when
 * its state changes rather than when a promise resolves. Rules are
 * synchronous for the same reason a network round-trip would show a tip a
 * beat after the page did, while the reader is already doing something else:
 * await first, then declare the tip.
 *
 * Storage is optional and every access is guarded: a private window can have
 * `localStorage` present and throwing, and a tip system that breaks the page
 * it is meant to explain is worse than one that forgets.
 *
 * @module
 */

import { SvelteMap } from 'svelte/reactivity';
import type { TipConfig, TipState, TipStatus } from './types.ts';

const DEFAULT_PREFIX = 'tips:';

const TIP_STATUSES: ReadonlySet<unknown> = new Set<TipStatus>([
  'pending',
  'available',
  'dismissed',
  'completed',
]);

const isOptionalString = (value: unknown): boolean =>
  value === undefined || typeof value === 'string';

/** Whether `value` has the shape of a stored `TipState`. */
const isTipState = (value: unknown): value is TipState =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  typeof value.id === 'string' &&
  'status' in value &&
  TIP_STATUSES.has(value.status) &&
  'displayCount' in value &&
  typeof value.displayCount === 'number' &&
  (!('lastShown' in value) || isOptionalString(value.lastShown)) &&
  (!('dismissedAt' in value) || isOptionalString(value.dismissedAt)) &&
  (!('completedAt' in value) || isOptionalString(value.completedAt));

/**
 * The subset of the DOM `Storage` interface a tip store reads and writes, so a
 * test can pass a plain object.
 *
 * The signatures are the DOM `Storage` interface's own, `null` included: this
 * type exists so `globalThis.localStorage` satisfies it structurally.
 */
export interface TipStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

/** What `createTipStore` returns: registers tips, decides whether each may show, and records what the reader did with it. */
export interface TipStore {
  /** Declare a tip. Re-registering the same id replaces its configuration. */
  register: (config: TipConfig) => void;
  /** Whether this tip may show right now. */
  shouldDisplay: (id: string) => boolean;
  /** What is remembered about this tip. */
  getState: (id: string) => TipState;
  /** Record that it has just been shown. */
  markShown: (id: string) => void;
  /** The reader closed it: never show it again. */
  dismiss: (id: string) => void;
  /** The reader took its action: never show it again. */
  complete: (id: string) => void;
  /** Forget every tip's state — the "show me the tour again" button. */
  resetAll: () => void;
}

/** Milliseconds a frequency has to elapse before a tip may reappear. */
const INTERVALS: Readonly<Record<string, number>> = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};

/**
 * Storage that forgets when the page does.
 *
 * The fallback for a browser that refuses persistence, and the right storage
 * for a test or a Storybook story — a tip dismissed while reviewing one story
 * must not be invisible in the next reviewer's session.
 */
export const memoryTipStorage = (): TipStorage => {
  const memory = new Map<string, string>(); // oxlint-disable-line svelte/prefer-svelte-reactivity -- the storage backend, read through `getItem`.
  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
    removeItem: (key) => {
      memory.delete(key);
    },
  };
};

/**
 * `globalThis.localStorage` where it exists and is usable, and
 * {@link memoryTipStorage} where it does not — the server, and a browser that
 * refuses storage.
 */
export const browserTipStorage = (): TipStorage => {
  try {
    const storage = globalThis.localStorage;
    // Presence is not permission: Safari's private mode throws on write.
    storage.setItem('tips:probe', '1');
    storage.removeItem('tips:probe');
    return storage;
  } catch {
    return memoryTipStorage();
  }
};

/** Options for {@link createTipStore}. */
export interface TipStoreOptions {
  /** Defaults to {@link browserTipStorage}. */
  readonly storage?: TipStorage | undefined;
  /** The storage key prefix each tip's entry is written under. */
  readonly prefix?: string | undefined;
}

/** Whether a tip's `frequency` lets it show again now, given when it last showed. */
const frequencyAllows = (config: TipConfig, state: TipState): boolean => {
  if (state.lastShown === undefined) return true;
  const frequency = config.frequency ?? 'immediate';
  if (frequency === 'immediate') return true;
  if (frequency === 'once') return false;
  const since = Date.now() - new Date(state.lastShown).getTime();
  return since >= (INTERVALS[frequency] ?? 0);
};

/** A tip as never seen. */
const fresh = (id: string): TipState => ({ id, status: 'pending', displayCount: 0 });

/**
 * Build a tip store over the given storage.
 *
 * Call once, high in the tree, and hand it to the tips (or put it in a context
 * of the app's own). The in-memory state is what drives re-rendering; storage
 * is where it survives a reload.
 */
export const createTipStore = (options: TipStoreOptions = {}): TipStore => {
  const storage = options.storage ?? browserTipStorage();
  const prefix = options.prefix ?? DEFAULT_PREFIX;
  const configs = new Map<string, TipConfig>(); // oxlint-disable-line svelte/prefer-svelte-reactivity -- a plain cache, read on demand rather than rendered.
  // What this session wrote, reactive so a template reading a tip's state
  // follows `dismiss`, `complete` and `resetAll`. Reads never write it (a
  // template's read may not change state); what storage held is cached apart.
  const states = new SvelteMap<string, TipState>();
  const loaded = new Map<string, TipState>(); // oxlint-disable-line svelte/prefer-svelte-reactivity -- a cache of storage, read on demand; `states` carries the reactivity.

  const read = (id: string): TipState => states.get(id) ?? loaded.get(id) ?? load(id);

  const load = (id: string): TipState => {
    let stored = fresh(id);
    try {
      const raw = storage.getItem(`${prefix}${id}`);
      // Trusted only for its shape: it is this app's own write, and a corrupt
      // entry falls back to "never seen" rather than throwing at the reader.
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (isTipState(parsed)) stored = parsed;
      }
    } catch {
      /* unreadable or malformed — treat the tip as unseen */
    }
    loaded.set(id, stored);
    return stored;
  };

  const write = (next: TipState): void => {
    states.set(next.id, next);
    try {
      storage.setItem(`${prefix}${next.id}`, JSON.stringify(next));
    } catch {
      /* storage refused; the in-memory state still drives this session */
    }
  };

  return {
    register: (config) => {
      configs.set(config.id, config);
    },

    getState: read,

    shouldDisplay: (id) => {
      const config = configs.get(id);
      // An unregistered tip shows nothing: a typo in an id should be an absent
      // tip, not a tip with no rules.
      if (config === undefined) return false;
      const state = read(id);
      if (state.status === 'dismissed' || state.status === 'completed') return false;
      if (config.maxDisplayCount !== undefined && state.displayCount >= config.maxDisplayCount) {
        return false;
      }
      if (!frequencyAllows(config, state)) return false;
      return (config.rules ?? []).every((rule) => rule.evaluate());
    },

    markShown: (id) => {
      const state = read(id);
      write({
        ...state,
        status: 'available',
        displayCount: state.displayCount + 1,
        lastShown: new Date().toISOString(), // oxlint-disable-line svelte/prefer-svelte-reactivity -- formatted at once, never kept.
      });
    },

    dismiss: (id) => {
      write({ ...read(id), status: 'dismissed', dismissedAt: new Date().toISOString() }); // oxlint-disable-line svelte/prefer-svelte-reactivity -- formatted at once, never kept.
    },

    complete: (id) => {
      write({ ...read(id), status: 'completed', completedAt: new Date().toISOString() }); // oxlint-disable-line svelte/prefer-svelte-reactivity -- formatted at once, never kept.
    },

    resetAll: () => {
      const ids = [...states.keys(), ...loaded.keys(), ...configs.keys()];
      for (const id of ids.filter((each, index) => ids.indexOf(each) === index)) {
        // Written rather than deleted, so a reader that saw the old state re-runs.
        states.set(id, fresh(id));
        loaded.delete(id);
        try {
          storage.removeItem(`${prefix}${id}`);
        } catch {
          /* storage refused; the in-memory reset still stands */
        }
      }
    },
  };
};
