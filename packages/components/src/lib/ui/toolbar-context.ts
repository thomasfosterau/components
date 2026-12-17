/**
 * What a `Toolbar` lends its controls: whether the whole toolbar is
 * disabled. Its arrow-key order is read from the DOM (`roving-focus.ts`).
 *
 * @module
 */

import { typedContext } from '../typed-context.ts';

interface ToolbarContext {
  readonly disabled: () => boolean;
}

const [getToolbar, setToolbar] = typedContext<ToolbarContext>();

/** Lend `toolbar` to the controls below. */
export function setToolbarContext(toolbar: ToolbarContext): void {
  setToolbar(toolbar);
}

/** Whether the enclosing `Toolbar` is disabled; `false` outside one. Call during component init; the result is a getter. */
export function toolbarDisabled(): () => boolean {
  const toolbar = getToolbar();
  return () => toolbar?.disabled() ?? false;
}
