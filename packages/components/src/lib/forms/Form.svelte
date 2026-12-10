<!-- @component
A `<form>` that, after a submit, moves focus to the first control marked `aria-invalid="true"`.
-->
<!--
  Native validation is off (`novalidate`), so the app's own errors are the
  ones shown. Focus moves after the submit event once the render settles, and
  again when an enhanced request settles, since a server's errors arrive then.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLFormAttributes } from 'svelte/elements';
  import { getComponentsContext, type EnhanceForm } from '../context.svelte.ts';
  import { afterRender, focusFirstInvalid } from './focus-invalid.ts';

  interface Props extends HTMLFormAttributes {
    /** The form's controls. */
    children: Snippet;
    /**
     * The app's own `use:enhance`. Omitted, the components context's `enhance`
     * applies; with neither, the form submits natively.
     */
    enhance?: EnhanceForm | undefined;
    /**
     * Move focus to the first invalid control after a submit.
     * @defaultValue `true`
     */
    focusInvalid?: boolean | undefined;
    /**
     * Leave the browser's constraint validation off, so its bubbles don't
     * compete with the app's errors.
     * @defaultValue `true`
     */
    novalidate?: boolean | undefined;
  }

  let {
    children,
    enhance,
    focusInvalid = true,
    novalidate = true,
    onsubmit,
    class: className,
    ...rest
  }: Props = $props();

  const context = getComponentsContext();

  const settle = async (form: HTMLFormElement): Promise<void> => {
    if (!focusInvalid) return;
    await afterRender();
    focusFirstInvalid(form);
  };

  const attach = (form: HTMLFormElement): void | (() => void) =>
    (enhance ?? context.enhance)?.(form, {
      onSubmit: () => undefined,
      onResult: () => {
        void settle(form);
      },
    });
</script>

<form
  {...rest}
  {novalidate}
  class={className}
  onsubmit={(event) => {
    onsubmit?.(event);
    void settle(event.currentTarget);
  }}
  {@attach attach}
>
  {@render children()}
</form>
