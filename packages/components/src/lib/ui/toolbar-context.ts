/**
 * What a `Toolbar` lends its controls: whether the whole toolbar is
 * disabled. Its arrow-key order is read from the DOM (`roving-focus.ts`).
 *
 * @module
 */

import { getContext, setContext } from 'svelte';

const TOOLBAR_KEY = Symbol.for('@thomasfosterau/components/toolbar');

interface ToolbarContext {
  readonly disabled: () => boolean;
}

/** Lend `toolbar` to the controls below. */
export function setToolbarContext(toolbar: ToolbarContext): void {
  setContext(TOOLBAR_KEY, toolbar);
}

/** Whether the enclosing `Toolbar` is disabled; `false` outside one. Call during component init; the result is a getter. */
export function toolbarDisabled(): () => boolean {
  const toolbar = getContext<ToolbarContext | undefined>(TOOLBAR_KEY);
  return () => toolbar?.disabled() ?? false;
}
