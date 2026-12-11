<!-- @component
A text field inside a `Toolbar` ("Find", a page number, a zoom level): one of its arrow-key stops.
-->
<!--
  ToolbarInput — a native `<input>` marked as a toolbar item. The caret
  keeps the arrow keys until it reaches the end they point to: → leaves only
  from the end of the text (← only from the start, mirrored in RTL), and
  Home, End and Shift-selection stay with the field. Reached by an arrow
  key, its text is selected, so typing replaces it.

  Named by `label` (`aria-label`); a toolbar has no room for a visible
  label. Disabled, or in a disabled `Toolbar`, it stays in the arrow-key
  order as `aria-disabled` and `readonly`, so a reader still finds it.
-->
<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import type { Size } from './tones.ts';
  import { toolbarDisabled } from './toolbar-context.ts';

  interface Props extends Omit<HTMLInputAttributes, 'size' | 'value' | 'children'> {
    /** Accessible name ("Find", "Page"). */
    label: string;
    /** The text. Bindable. */
    value?: string | undefined;
    /** @defaultValue `'sm'` */
    size?: Size | undefined;
    /** Keep the field in the arrow-key order but refuse edits, as `aria-disabled` and `readonly`. */
    disabled?: boolean | undefined;
  }

  let {
    label,
    value = $bindable(''),
    size = 'sm',
    disabled = false,
    readonly,
    type = 'text',
    class: className,
    ...rest
  }: Props = $props();

  const inDisabledToolbar = toolbarDisabled();
  const off = $derived(disabled || inDisabledToolbar());

  const sizeClass: Record<Size, string> = {
    xs: 'input-xs',
    sm: 'input-sm',
    md: 'input-md',
    lg: 'input-lg',
    xl: 'input-xl',
  };
</script>

<input
  {...rest}
  {type}
  bind:value
  data-roving-item
  aria-label={label}
  aria-disabled={off ? 'true' : undefined}
  readonly={off || readonly}
  class={['input w-auto', sizeClass[size], off && 'input-disabled cursor-not-allowed', className]}
/>
