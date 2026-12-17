/**
 * The app-integration seam.
 *
 * A component here must not import `$app/*`: that would tie the package to
 * SvelteKit and make it untestable outside one. The things an app has to
 * supply — how a path becomes an href, how to navigate, which href is the
 * current page, which locale `Intl` should format for, and how a POST form
 * is progressively enhanced — are read from this injected context instead. It carries NO copy: every user-facing
 * string a component renders is a prop with an English default, so an i18n
 * app passes its own messages at the call site. This differs on purpose from
 * `@thomasfosterau/prosekit-svelte`, whose `setEditorMessages` puts an
 * editor's copy in context: components keeps strings as props only, so add no
 * `messages` member here.
 *
 * The app calls {@link setComponentsContext} once in its root layout. When
 * no provider is mounted — unit tests, Storybook, a plain Svelte app —
 * {@link defaultComponentsContext} supplies identity hrefs, `window.location`
 * for navigation and the current-page check, and the runtime's default
 * locale, so every component works unwired.
 *
 * @module
 */

import { getContext, setContext } from 'svelte';

/** What an app supplies through `setComponentsContext`: link resolution, navigation, the current-page check, the formatting locale and form enhancement. */
export interface ComponentsContext {
  /**
   * The locale(s) `Intl` formatters use when a component is given none.
   * `undefined` means the runtime default. A function, not a value, so a
   * reactive i18n runtime is re-read on every render.
   */
  readonly locale: () => string | readonly string[] | undefined;
  /** Resolve an app-relative path (`/books/1`) to the href to render. */
  readonly href: (path: string) => string;
  /** Client-side navigation (SvelteKit's `goto` in an app). */
  readonly navigate: (url: string) => Promise<void> | void;
  /** Whether `href` is the page currently shown — drives `aria-current="page"`. */
  readonly isCurrent: (href: string) => boolean;
  /**
   * The app's progressive enhancement for a POST `<form>` (in SvelteKit, a
   * wrapper over `$app/forms`' `enhance`), returning its teardown if it has
   * one. Every form-mode component given no `enhance` of its own uses this;
   * `undefined` leaves those forms as plain POSTs.
   */
  readonly enhance: EnhanceForm | undefined;
  /**
   * Which way text runs, so arrow keys follow it. `undefined` falls back to
   * the document's `dir`. The app still sets `dir` on `<html>` itself; this
   * only tells components. A function, so a reactive locale is re-read.
   */
  readonly direction: () => Direction | undefined;
}

/** Which way text runs. */
export type Direction = 'ltr' | 'rtl';

/**
 * A progressive enhancement attached to a `<form>` element, returning its
 * teardown if it has one. A component that shows a pending state passes
 * `submission`; call its `onSubmit` when the request starts and `onResult`
 * when it settles, or the component never leaves its idle state.
 */
export type EnhanceForm = (
  form: HTMLFormElement,
  submission?: FormSubmission,
) => void | (() => void);

/** The lifecycle hooks a component hands an {@link EnhanceForm}. */
export interface FormSubmission {
  /** The enhanced request has started. */
  readonly onSubmit: () => void;
  /** The request settled; `type` is the action result's (`'success'`, `'failure'`, `'redirect'`, `'error'`). */
  readonly onResult: (result: { readonly type: string }) => void;
}

const hasWindow = (): boolean => typeof globalThis.window !== 'undefined';

/** The pathname of the document currently shown, or `''` off the client. */
const currentPathname = (): string => (hasWindow() ? globalThis.window.location.pathname : '');

/** The context used when no provider is mounted. */
export const defaultComponentsContext: ComponentsContext = {
  locale: () => undefined,
  href: (path) => path,
  navigate: (url) => {
    if (hasWindow()) globalThis.window.location.assign(url);
  },
  isCurrent: (href) => href !== '' && href === currentPathname(),
  enhance: undefined,
  direction: () => undefined,
};

const CONTEXT_KEY = Symbol('@thomasfosterau/components:context');

/**
 * Provide the app-integration context. Call once, high in the tree (the root
 * layout). Omitted members — or members passed as `undefined` — fall back to
 * {@link defaultComponentsContext} individually.
 */
export function setComponentsContext(context: {
  readonly [K in keyof ComponentsContext]?: ComponentsContext[K] | undefined;
}): void {
  setContext<ComponentsContext>(CONTEXT_KEY, {
    locale: context.locale ?? defaultComponentsContext.locale,
    href: context.href ?? defaultComponentsContext.href,
    navigate: context.navigate ?? defaultComponentsContext.navigate,
    isCurrent: context.isCurrent ?? defaultComponentsContext.isCurrent,
    enhance: context.enhance ?? defaultComponentsContext.enhance,
    direction: context.direction ?? defaultComponentsContext.direction,
  });
}

/** Read the app-integration context, falling back to {@link defaultComponentsContext}. */
export function getComponentsContext(): ComponentsContext {
  return getContext<ComponentsContext | undefined>(CONTEXT_KEY) ?? defaultComponentsContext;
}

/**
 * The reading direction a component should follow: the context's, else the
 * computed `direction` of `element` (or of the document), else `'ltr'` off
 * the client.
 */
export function readingDirection(
  context: ComponentsContext = getComponentsContext(),
  element?: Element,
): Direction {
  const given = context.direction();
  if (given !== undefined) return given;
  if (typeof document === 'undefined') return 'ltr';
  return getComputedStyle(element ?? document.documentElement).direction === 'rtl' ? 'rtl' : 'ltr';
}
