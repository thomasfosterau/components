<!-- @component
The daisyUI `btn` with tone, variant and size; `loading` disables it and sets `aria-busy` without changing its name. `type` defaults to `button`, not the native `submit`.
-->
<!--
  Button — the daisyUI `btn`, with tone / variant / size chosen from literal
  lookup tables and a `loading` state that is a real busy state rather than a
  spinner drawn over a live control.

  ARIA contract: a native `<button>`, so role and keyboard (Enter and Space)
  come from the platform and nothing is hand-rolled. While `loading` the
  button is `disabled` AND `aria-busy="true"` — disabled alone says "you may
  not", busy says "it is already happening" — and the spinner that replaces
  the leading icon is `aria-hidden`, because the accessible name must not
  change when the state does.

  `type` defaults to `button`: a button inside a form that does not say what
  it is submits it, which is almost never what a call site means.

  `focusableWhenDisabled` keeps a disabled or loading button in the tab
  order: it is `aria-disabled` rather than `disabled`, so focus doesn't drop
  mid-press and a tooltip can say why it's unavailable, and its clicks
  (keyboard-made ones included) are cancelled. daisyUI sets
  `pointer-events: none` on `[aria-disabled=true]`, which would stop the
  hover, so `pointer-events-auto` undoes it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Spinner from './Spinner.svelte';
  import {
    buttonShape,
    buttonSize,
    buttonTone,
    buttonVariant,
    type ButtonShape,
    type ButtonVariant,
    type Size,
    type Tone,
  } from './tones.ts';

  interface Props extends HTMLButtonAttributes {
    /** Semantic colour. Omitted, the button is daisyUI's neutral `btn`. */
    tone?: Tone | undefined;
    /**
     * daisyUI button style.
     * @defaultValue `'solid'`
     */
    variant?: ButtonVariant | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: Size | undefined;
    /**
     * Outline; `'pill'` is fully rounded, as chips are.
     * @defaultValue `'default'`
     */
    shape?: ButtonShape | undefined;
    /** Disables the button, marks it busy and shows a spinner. */
    loading?: boolean | undefined;
    /**
     * Disabled or loading, stay focusable (`aria-disabled`) instead of `disabled`.
     * @defaultValue `false`
     */
    focusableWhenDisabled?: boolean | undefined;
    /** Full-width. */
    block?: boolean | undefined;
    /** Leading icon, replaced by the spinner while `loading`. */
    icon?: Snippet<[]> | undefined;
    /** The button text; its accessible name. */
    children: Snippet<[]>;
  }

  let {
    tone,
    variant = 'solid',
    size = 'md',
    loading = false,
    block = false,
    shape = 'default',
    icon,
    children,
    type = 'button',
    disabled = false,
    focusableWhenDisabled = false,
    class: className,
    onclickcapture,
    ...rest
  }: Props = $props();

  const unavailable = $derived(disabled === true || loading);

  /** A disabled button that stays focusable must still not activate, nor reach the caller's capture handler. */
  const guard = (event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }): void => {
    if (!unavailable) {
      onclickcapture?.(event);
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  };
</script>

<button
  {...rest}
  {type}
  disabled={unavailable && !focusableWhenDisabled}
  aria-disabled={unavailable && focusableWhenDisabled ? 'true' : undefined}
  aria-busy={loading ? 'true' : undefined}
  class={[
    'btn',
    tone !== undefined && buttonTone[tone],
    buttonVariant[variant],
    buttonSize[size],
    buttonShape[shape],
    block && 'btn-block',
    unavailable && focusableWhenDisabled && 'btn-disabled pointer-events-auto cursor-not-allowed',
    className,
  ]}
  onclickcapture={guard}
>
  {#if loading}
    <Spinner decorative size="sm" />
  {:else if icon}
    {@render icon()}
  {/if}
  {@render children()}
</button>
