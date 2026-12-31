<!-- @component
A set of toggle buttons answering one question, exclusively or independently.
-->
<!--
  ToggleGroup — a segmented control (`type="single"`: Grid | List | Map,
  Day | Week | Month) or a set of independent toggles (`type="multiple"`:
  B / I / U, "Show: Annuals Perennials Bulbs"), as daisyUI `btn`s in a
  `join`. One Tab stop, arrow keys between items (`roving-focus.ts`).

  ARIA contract:
  - `type="multiple"`: a `role="group"` of buttons with `aria-pressed`;
    arrows move focus, Space / Enter toggles.
  - `type="single"`: a `radiogroup` of `role="radio"` buttons with
    `aria-checked`. As in an APG radio group, arrows move focus AND
    select, and Tab into the group lands on the checked item, not the
    first. With `required`, pressing the checked item does nothing, so one
    item always stays selected.
  - Named by `label` (`aria-label`) or, inside a `FormField`, by the label
    element (`labelId` → `aria-labelledby`); `describedBy` and `invalid` as
    every field control. An item's name never changes with state; an
    icon-only item reads its `label` as visually hidden text, and
    `tooltip` opts in to showing it on hover and focus.
  - An arrow with Alt, Ctrl, Meta or Shift does nothing, and the arrows
    across the orientation do nothing either.
  - A disabled item, or every item of a disabled group, is natively
    `disabled`, so the arrows skip it.
  - With `name`, the selection posts with a form: one hidden input per
    selected value.
-->
<script lang="ts" generics="V extends string">
  import { Check } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import {
    selectedValues,
    toggleClasses,
    toggleItemAttributes,
    toggleSetters,
    type ToggleGroupItem,
  } from './toggle-classes.ts';
  import { buttonSize, type ButtonVariant, type Size, type Tone } from './tones.ts';
  import { getComponentsContext } from '../context.svelte.ts';
  import { rovingFocus } from './roving-focus.ts';
  import Tooltip from './Tooltip.svelte';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'onchange' | 'children'> & {
    items: readonly ToggleGroupItem<V>[];
    /** Accessible name of the group ("View", "Formatting"); omit when `labelId` names it. */
    label?: string | undefined;
    /** `FieldControl`: the visible label's id; the group is `aria-labelledby` it. */
    labelId?: string | undefined;
    /** `FieldControl`: space-separated ids for `aria-describedby`. */
    describedBy?: string | undefined;
    /** `FieldControl`: the field is in error. */
    invalid?: boolean | undefined;
    /** Posts the selection with a form: one hidden input per selected value. */
    name?: string | undefined;
    /** @defaultValue `'horizontal'` */
    orientation?: 'horizontal' | 'vertical' | undefined;
    /** @defaultValue `true` */
    loop?: boolean | undefined;
    /**
     * Colour of a pressed item.
     * @defaultValue `'primary'`
     */
    tone?: Tone | undefined;
    /**
     * Look of an unpressed item.
     * @defaultValue `'solid'`
     */
    variant?: ButtonVariant | undefined;
    /** @defaultValue `'md'` */
    size?: Size | undefined;
    /** Stretch to the container's width, items sharing it equally. */
    block?: boolean | undefined;
    /** A check mark (`aria-hidden`) on pressed items, a second non-colour cue. */
    showCheck?: boolean | undefined;
    /** Show icon-only items' labels in a tooltip on hover and focus. */
    tooltip?: boolean | undefined;
    disabled?: boolean | undefined;
    /** Per-item content in place of icon + label; the label stays the name unless you render it. */
    item?: Snippet<[ToggleGroupItem<V>, { pressed: boolean }]> | undefined;
  } & (
      | {
          type: 'single';
          /** The selected value, `''` for none. Bindable. */
          value?: V | '' | undefined;
          onValueChange?: ((value: V | '') => void) | undefined;
          /**
           * Keep one item selected: pressing the selected item does nothing.
           * @defaultValue `false`
           */
          required?: boolean | undefined;
        }
      | {
          type: 'multiple';
          /** The selected values. Bindable. */
          value?: readonly V[] | undefined;
          onValueChange?: ((value: V[]) => void) | undefined;
          /** `FieldControl`: accepted for the spread; a multiple group may be empty. */
          required?: boolean | undefined;
        }
    );

  let {
    type,
    items,
    value = $bindable(),
    onValueChange,
    required = false,
    label,
    labelId,
    describedBy = '',
    invalid = false,
    name,
    orientation = 'horizontal',
    loop = true,
    tone = 'primary',
    variant = 'solid',
    size = 'md',
    block = false,
    showCheck = false,
    tooltip = false,
    disabled = false,
    item: itemBody,
    class: className,
    ...rest
  }: Props = $props();

  const selected = $derived(selectedValues(value));

  const setters = toggleSetters<V>(
    () => ({ items, required, type, onValueChange }),
    (next) => (value = next),
  );

  const context = getComponentsContext();

  /** The root's role, name, description and state. */
  const rootAttributes = $derived({
    role: type === 'single' ? 'radiogroup' : 'group',
    'aria-label': labelId === undefined ? label : undefined,
    'aria-labelledby': labelId,
    'aria-describedby': describedBy === '' ? undefined : describedBy,
    'aria-invalid': invalid ? 'true' : undefined,
    'aria-required': type === 'single' && required ? 'true' : undefined,
    'aria-orientation': type === 'single' ? orientation : undefined,
    'data-orientation': orientation,
    'data-disabled': disabled ? '' : undefined,
  } as const);

  const itemShape = (entry: ToggleGroupItem<V>): string | false =>
    block ? 'flex-1' : entry.iconOnly === true && 'btn-square';

  /** Single mode: an arrow key selects what it moves to. */
  function selectFollowsFocus(item: HTMLElement): void {
    const next = item.dataset['value'];
    if (type === 'single' && next !== undefined && next !== value) setters.single(next);
  }

  function onItemClick(
    event: MouseEvent,
    entry: ToggleGroupItem<V>,
    extra: Record<string, unknown>,
  ): void {
    const tip = extra['onclick'];
    if (typeof tip === 'function') tip(event);
    setters.press(selected, entry.value);
  }
</script>

<div
  {...rest}
  {...rootAttributes}
  {@attach rovingFocus({
    orientation,
    loop,
    context,
    preferSelected: type === 'single',
    onMove: selectFollowsFocus,
  })}
  class={['join', orientation === 'vertical' && 'join-vertical', block && 'flex w-full', className]}
>
  {#each items as entry (entry.value)}
    {#if tooltip && entry.iconOnly}
      <Tooltip text={entry.label}>
        {#snippet children({ props: tip })}{@render itemButton(entry, tip)}{/snippet}
      </Tooltip>
    {:else}
      {@render itemButton(entry, {})}
    {/if}
  {/each}
</div>

{#snippet itemButton(entry: ToggleGroupItem<V>, extra: Record<string, unknown>)}
  {const pressed = $derived(selected.includes(entry.value))}
  {const off = $derived(disabled || entry.disabled === true)}
  <button
    {...extra}
    data-roving-item
    type="button"
    {...toggleItemAttributes(type, pressed, entry.value, off)}
    data-orientation={orientation}
    disabled={off}
    onclick={(event) => onItemClick(event, entry, extra)}
    class={[
      'btn join-item',
      buttonSize[size],
      toggleClasses(pressed, tone, variant),
      itemShape(entry),
    ]}
  >
    {#if itemBody}
      {@render itemBody(entry, { pressed })}
    {:else}
      {#if showCheck && pressed}<Check class="size-4" aria-hidden="true" />{/if}
      {@render entry.icon?.()}
      {#if entry.iconOnly}<span class="sr-only">{entry.label}</span>{:else}{entry.label}{/if}
    {/if}
  </button>
{/snippet}

{#if name !== undefined}
  {#each selected as selectedValue (selectedValue)}
    <input type="hidden" {name} value={selectedValue} />
  {/each}
{/if}
