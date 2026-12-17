/**
 * Every context in the library comes from `typedContext`: an object key, so
 * nothing outside the module can read it, and one type for both ends.
 *
 * @module
 */

import { getContext, hasContext, setContext } from 'svelte';

/**
 * A context's getter and setter, tied to one type, like Svelte's
 * `createContext`. The getter returns `undefined` outside a provider rather
 * than throwing, so optional contexts can fall back and required ones can
 * throw a message that names the missing component. (Svelte's own `has`
 * getter needs 5.57; the peer floor is lower.)
 */
export function typedContext<T>(): readonly [get: () => T | undefined, set: (value: T) => T] {
  const key = {};
  return [
    () => (hasContext(key) ? getContext<T>(key) : undefined),
    (value) => setContext(key, value),
  ];
}
