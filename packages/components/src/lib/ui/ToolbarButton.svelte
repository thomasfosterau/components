<!-- @component
A button inside a `Toolbar`: one of its roving-focus controls, wearing the library's `Button`.
-->
<!--
  ToolbarButton — the library's `Button`, marked as a toolbar item, so the
  button look and the `loading` contract stay one implementation.
  `iconOnly` hides the text visually; it stays the accessible name (never
  `title`). As a `Toolbar` overflow item it takes the attributes `item` is
  given by spread.

  A disabled toolbar button stays in the arrow-key order by default
  (`aria-disabled`, clicks cancelled), so a reader moving along the toolbar
  finds it and hears that it is unavailable, as the APG toolbar advises.
  `focusableWhenDisabled={false}` takes it out. A disabled `Toolbar`
  disables it too.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Button from './Button.svelte';
  import { toolbarDisabled } from './toolbar-context.ts';
  import type { ButtonVariant, Size, Tone } from './tones.ts';

  interface Props extends Omit<HTMLButtonAttributes, 'type' | 'children'> {
    /** Semantic colour. */
    tone?: Tone | undefined;
    /** @defaultValue `'ghost'` */
    variant?: ButtonVariant | undefined;
    /** @defaultValue `'sm'` */
    size?: Size | undefined;
    /** Leading icon. */
    icon?: Snippet<[]> | undefined;
    /** Hide the text visually; it remains the accessible name. */
    iconOnly?: boolean | undefined;
    /** The button text; its accessible name. */
    children: Snippet<[]>;
    /**
     * Keep a disabled button in the toolbar's arrow-key order, as `aria-disabled`.
     * @defaultValue `true`
     */
    focusableWhenDisabled?: boolean | undefined;
  }

  let {
    tone,
    variant = 'ghost',
    size = 'sm',
    icon,
    iconOnly = false,
    children,
    disabled,
    focusableWhenDisabled = true,
    class: className,
    ...rest
  }: Props = $props();

  const inDisabledToolbar = toolbarDisabled();
</script>

<Button
  {...rest}
  data-roving-item
  {tone}
  {variant}
  {size}
  {icon}
  disabled={(disabled ?? false) || inDisabledToolbar()}
  {focusableWhenDisabled}
  class={[iconOnly && 'btn-square', className]}
>
  {#if iconOnly}<span class="sr-only">{@render children()}</span>{:else}{@render children()}{/if}
</Button>
