<!-- @component
A `type="search"` field with a leading icon, a clear button while there is text, and a spinner while `pending`. `name` defaults to `'q'` and `placeholder` to `'Search'`.
-->
<!--
  SearchInput — a `type="search"` field in daisyUI's composite `input`
  wrapper, with a leading icon, a clear button while there is text, and a
  spinner while `pending`.

  Built on `TextInput`'s `leading` / `trailing`, whose wrapper is a `<div>`,
  not a `<label>`: the clear button lives inside it, and a button inside a
  label is both mis-named (the label's text becomes part of ITS name) and
  label-activated (clicking it also focuses the field). The visible label is
  optional — `label` always supplies the accessible name.

  ARIA contract: the leading magnifier is `aria-hidden`, because the field's
  own name already says what it is; the clear button is a real button with a
  visually-hidden name rather than a bare glyph; the spinner is `aria-hidden`,
  because a busy state must not change the field's accessible name.

  `onQueryChange` fires on every keystroke (feed it to whatever debounce the app
  uses) and `onSubmit` on Enter.
-->
<script lang="ts">
  import { Search, X } from '@lucide/svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';
  import IconButtonCore from '../ui/IconButtonCore.svelte';
  import Spinner from '../ui/Spinner.svelte';
  import type { FieldSize } from './field-types.ts';
  import TextInput from './TextInput.svelte';

  interface Props extends Omit<HTMLInputAttributes, 'type' | 'value' | 'size' | 'prefix'> {
    /** Accessible name of the field. */
    label: string;
    /**
     * The query. Bindable.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /** Fires on every change with the current text. */
    onQueryChange?: ((query: string) => void) | undefined;
    /** Fires on Enter with the current text. */
    onSubmit?: ((query: string) => void) | undefined;
    /** Fires after the clear button empties the field. */
    onClear?: (() => void) | undefined;
    /** A search is in flight. */
    pending?: boolean | undefined;
    /**
     * Accessible name of the clear button.
     * @defaultValue `'Clear search'`
     */
    clearLabel?: string | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
  }

  let {
    label,
    value = $bindable(''),
    onQueryChange,
    onSubmit,
    onClear,
    pending = false,
    clearLabel = 'Clear search',
    size = 'md',
    name = 'q',
    placeholder = 'Search',
    class: className,
    ...rest
  }: Props = $props();

  const clear = (): void => {
    value = '';
    onQueryChange?.('');
    onClear?.();
  };
</script>

{#snippet magnifier()}
  <Search class="size-4 opacity-60" aria-hidden="true" />
{/snippet}

{#snippet status()}
  {#if pending}
    <Spinner decorative size="xs" />
  {:else if value !== ''}
    <IconButtonCore label={clearLabel} size="xs" shape="circle" onclick={clear}>
      {#snippet icon()}<X class="size-3.5" />{/snippet}
    </IconButtonCore>
  {/if}
{/snippet}

<TextInput
  {...rest}
  type="search"
  {name}
  {placeholder}
  {size}
  class={className}
  aria-label={label}
  bind:value
  leading={magnifier}
  trailing={status}
  oninput={(event) => {
    rest.oninput?.(event);
    onQueryChange?.(value);
  }}
  onkeydown={(event) => {
    rest.onkeydown?.(event);
    if (event.key === 'Enter' && !event.defaultPrevented) {
      event.preventDefault();
      onSubmit?.(value);
    }
  }}
/>
