<!-- @component
A set of toggles inside a `Toolbar` (Bold / Italic, alignment), sharing the toolbar's single Tab stop.
-->
<!--
  ToolbarToggleGroup — `ToggleGroup`'s props and look, but its items are
  the toolbar's own items rather than a nested `ToggleGroup`'s: a nested
  group keeps its own roving focus, and the toolbar's one Tab stop breaks.
  Here ← / → run across the whole toolbar.

  `type="multiple"`: a `role="group"` of `aria-pressed` buttons.
  `type="single"`: the items are `radio`s, so the group is overridden to a
  `radiogroup`; as in the APG toolbar example, the arrows only move focus
  across the toolbar and Space / Enter selects. With `required`, pressing
  the selected item does nothing.

  A disabled item, a disabled group or a disabled toolbar keeps its items in
  the arrow-key order as `aria-disabled`, and pressing them does nothing.
-->
<script lang="ts" generics="V extends string">
  import {
    selectedValues,
    toggleClasses,
    toggleItemAttributes,
    toggleSetters,
    type ToggleGroupItem,
  } from './toggle-classes.ts';
  import { buttonSize, type ButtonVariant, type Size, type Tone } from './tones.ts';
  import { toolbarDisabled } from './toolbar-context.ts';

  type Props = {
    items: readonly ToggleGroupItem<V>[];
    /** Accessible name of the set ("Text style", "Alignment"). */
    label: string;
    /** @defaultValue `'primary'` */
    tone?: Tone | undefined;
    /** @defaultValue `'ghost'` */
    variant?: ButtonVariant | undefined;
    /** @defaultValue `'sm'` */
    size?: Size | undefined;
    /** Disable every item; they stay in the toolbar's arrow-key order, as `aria-disabled`. */
    disabled?: boolean | undefined;
    class?: string | undefined;
  } & (
    | {
        type: 'single';
        /** The selected value, `''` for none. Bindable. */
        value?: V | '' | undefined;
        onValueChange?: ((value: V | '') => void) | undefined;
        /** Pressing the selected item does nothing. */
        required?: boolean | undefined;
      }
    | {
        type: 'multiple';
        /** The selected values. Bindable. */
        value?: readonly V[] | undefined;
        onValueChange?: ((value: V[]) => void) | undefined;
        required?: undefined;
      }
  );

  let {
    type,
    items,
    label,
    value = $bindable(),
    onValueChange,
    required = false,
    tone = 'primary',
    variant = 'ghost',
    size = 'sm',
    disabled = false,
    class: className,
  }: Props = $props();

  const setters = toggleSetters<V>(
    () => ({ items, required, type, onValueChange }),
    (next) => (value = next),
  );
  const inDisabledToolbar = toolbarDisabled();

  const selected = $derived(selectedValues(value));

  const isOff = (entry: ToggleGroupItem<V>): boolean =>
    disabled || inDisabledToolbar() || entry.disabled === true;

  /** Press `entry`: single mode selects it (or clears it, unless `required`), multiple mode flips it. */
  function press(entry: ToggleGroupItem<V>): void {
    if (isOff(entry)) return;
    setters.press(selected, entry.value);
  }
</script>

<div
  role={type === 'single' ? 'radiogroup' : 'group'}
  aria-label={label}
  data-disabled={disabled ? '' : undefined}
  class={['inline-flex items-center gap-0.5', className]}
>
  {#each items as entry (entry.value)}
    {const pressed = $derived(selected.includes(entry.value))}
    {const off = $derived(isOff(entry))}
    <button
      type="button"
      data-roving-item
      {...toggleItemAttributes(type, pressed, entry.value, off)}
      aria-disabled={off ? 'true' : undefined}
      onclick={() => press(entry)}
      class={[
        'btn',
        buttonSize[size],
        toggleClasses(pressed, tone, variant),
        entry.iconOnly === true && 'btn-square',
        off && 'btn-disabled pointer-events-auto cursor-not-allowed',
      ]}
    >
      {@render entry.icon?.()}
      {#if entry.iconOnly}<span class="sr-only">{entry.label}</span>{:else}{entry.label}{/if}
    </button>
  {/each}
</div>
