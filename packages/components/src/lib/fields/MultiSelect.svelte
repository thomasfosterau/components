<!-- @component
Several choices (or one, with `type="single"`) from a known list in a compact trigger that summarises them, on bits-ui's `Select`.
-->
<!--
  MultiSelect — any number of options from a medium-sized known list: the
  trigger summarises the selection ("Full sun, Well-drained, +1"), a listbox
  popover holds the options with checkmarks. Built on bits-ui's `Select`
  with `type="multiple"`, bound to a `string[]`.

  When to use which: `CheckboxGroup` puts every option on screen (right for
  about seven or fewer); `Select` is the native single-choice `<select>`;
  `MultiSelect` is for a longer list where several may be chosen. It takes
  the same `options` shape as `Select`, so the two swap at the call site. It
  is a separate component rather than a mode on `Select` because `Select`'s
  point is to be the native control, with no script and the platform picker.

  ARIA contract (APG select-only combobox / listbox): bits-ui gives the
  trigger `role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded` and
  `aria-controls`; the content `role="listbox"` with `aria-multiselectable`;
  each option `role="option"` with `aria-selected` (and `aria-disabled`,
  which bits-ui 2.20 leaves out, added here); typeahead (fed from
  `options` through bits-ui's `items`), Home / End, and Escape / Tab closing
  with focus back on the trigger. Selecting an option keeps the listbox open.
  This file adds the trigger's name (the `FieldControl` id goes on the
  trigger, so `FormField`'s `<label for>` names it), `aria-describedby`,
  `aria-invalid`, `aria-required`, the summary text and the `aria-hidden`
  check icon.

  The summary is plain text, not removable badges: focusable children inside
  a button-like trigger are an accessibility trap.

  Options with a `group` sit in a bits-ui `Select.Group` (`role="group"`)
  named by its heading. `readonly` keeps the list browsable but ignores
  every toggle, and sets `aria-readonly`; the values still post. `required`
  renders a visually hidden, empty-while-nothing-is-chosen input carrying
  the constraint, so a wrapping form won't submit with no value; when the
  browser reports it, focus moves on to the trigger.

  `type="single"` makes it a custom single-value select bound through
  `value`: for options that need more than text (an icon, a description,
  through `option`) where the native `Select` can't render them. Choosing
  closes the list, and `name` posts the one value. Typing on the closed
  trigger selects the next option whose label matches, without opening, as
  a native select does (`readonly` ignores it).

  A list taller than the space it has (at most 18rem) scrolls, with
  bits-ui's scroll arrows at its top and bottom: `aria-hidden`, since the
  keys already scroll, and resting the pointer on one scrolls the list.

  `values` is always kept in `options` order, whatever order the reader
  clicked in, so the summary is stable. `name` posts one hidden input per
  value, in option order (and nothing at all while none is selected).
-->
<script lang="ts">
  import { Check, ChevronDown, ChevronUp } from '@lucide/svelte';
  import { Select } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import {
    groupFieldOptions,
    selectSize,
    toFieldOptions,
    type FieldOption,
    type FieldOptionInput,
    type FieldSize,
  } from './field-types.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'id'> {
    /** The options; bare strings are both value and label. */
    options: readonly FieldOptionInput[];
    /**
     * `'single'` picks one value, bound through `value`, and closes on a pick.
     * @defaultValue `'multiple'`
     */
    type?: 'multiple' | 'single' | undefined;
    /** The selected value with `type="single"`. Bindable. */
    value?: string | undefined;
    /**
     * The selected values, in option order. Bindable.
     * @defaultValue `[]`
     */
    values?: string[] | undefined;
    /**
     * Trigger text while nothing is selected.
     * @defaultValue `'Select…'`
     */
    placeholder?: string | undefined;
    /** Posts each selected value under this name, one hidden input per value. */
    name?: string | undefined;
    /**
     * Show at most this many labels in the trigger, then the overflow count.
     * @defaultValue `2`
     */
    maxShown?: number | undefined;
    /**
     * Formats the overflow count, e.g. `(n) => \`+${n} more\``.
     * @defaultValue `(n) => \`+${n}\``
     */
    formatOverflow?: ((hidden: number) => string) | undefined;
    /** Renders one option's body (an icon, a description); defaults to its label. */
    option?: Snippet<[FieldOption, { selected: boolean }]> | undefined;
    /**
     * Render the listbox into `<body>`.
     * @defaultValue `true`
     */
    portal?: boolean | undefined;
    /**
     * The list opens and can be browsed, but the selection can't change.
     * @defaultValue `false`
     */
    readonly?: boolean | undefined;
    /**
     * Disables the trigger.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /**
     * daisyUI size step of the trigger.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /** `FieldControl`: the trigger's `id`, which `FormField`'s label points at. Minted when omitted. */
    id?: string | undefined;
    /**
     * `FieldControl`: the visible label's id. Not used — the trigger is a
     * `<button>`, so the `FormField`'s `<label for>` already names it; taken
     * here so a spread `FieldControl` does not leak it as an attribute.
     */
    labelId?: string | undefined;
    /**
     * `FieldControl`: space-separated ids for `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the field is in error — sets `aria-invalid` and `select-error`.
     * @defaultValue `false`
     */
    invalid?: boolean | undefined;
    /**
     * `FieldControl`: sets `aria-required` on the trigger, and stops a
     * wrapping form submitting while nothing is selected.
     * @defaultValue `false`
     */
    required?: boolean | undefined;
  }

  let {
    options,
    type = 'multiple',
    value = $bindable(),
    values = $bindable([]),
    placeholder = 'Select…',
    name,
    maxShown = 2,
    formatOverflow = (hidden: number) => `+${hidden}`,
    option,
    portal = true,
    readonly = false,
    disabled = false,
    size = 'md',
    id,
    labelId: _labelId,
    describedBy = '',
    invalid = false,
    required = false,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const triggerId = $derived(id ?? uid);
  const entries = $derived(toFieldOptions(options));
  const groups = $derived(groupFieldOptions(entries));
  const items = $derived(entries.map((entry) => ({ ...entry, disabled: entry.disabled === true })));
  const single = $derived(type === 'single');
  const chosen = $derived(single ? (value === undefined ? [] : [value]) : values);
  const selectedEntries = $derived(entries.filter((entry) => chosen.includes(entry.value)));
  const selectedLabels = $derived(selectedEntries.map((entry) => entry.label));
  const summary = $derived(
    selectedLabels.length <= maxShown
      ? selectedLabels.join(', ')
      : [
          ...selectedLabels.slice(0, maxShown),
          formatOverflow(selectedLabels.length - maxShown),
        ].join(', '),
  );

  const triggerText = $derived(selectedLabels.length === 0 ? placeholder : summary);
  const triggerAria = $derived({
    'aria-describedby': describedBy === '' ? undefined : describedBy,
    'aria-invalid': invalid ? ('true' as const) : undefined,
    'aria-required': required ? ('true' as const) : undefined,
    'aria-readonly': readonly ? ('true' as const) : undefined,
  });
  /** The hidden inputs `name` posts: one per selected value, none without a `name`. */
  const posted = $derived(name === undefined ? [] : selectedEntries);
  const constrained = $derived(required && !disabled);

  /** Keep `values` in option order, whatever order they were clicked in. */
  function setValues(next: string[]): void {
    if (readonly) return;
    values = entries.map((entry) => entry.value).filter((candidate) => next.includes(candidate));
  }

  function setValue(next: string): void {
    if (readonly) return;
    value = next === '' ? undefined : next;
  }
</script>

{#snippet optionBody(entry: FieldOption, selected: boolean)}
  <Check class={['size-4 shrink-0', !selected && 'invisible']} aria-hidden="true" />
  {#if option}
    {@render option(entry, { selected })}
  {:else}
    <span>{entry.label}</span>
  {/if}
{/snippet}

{#snippet optionItems(list: readonly FieldOption[])}
  {#each list as entry (entry.value)}
    <Select.Item
      value={entry.value}
      label={entry.label}
      disabled={entry.disabled === true}
      aria-disabled={entry.disabled === true ? 'true' : undefined}
      class="rounded-field data-highlighted:bg-base-200 flex cursor-pointer items-center gap-2 px-3 py-2 data-disabled:opacity-50 forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]"
    >
      {#snippet children({ selected })}{@render optionBody(entry, selected)}{/snippet}
    </Select.Item>
  {/each}
{/snippet}

{#snippet parts()}
  <Select.Trigger
    id={triggerId}
    {...triggerAria}
    class={['select w-full text-start', selectSize[size], invalid && 'select-error']}
  >
    <span class={['truncate', selectedLabels.length === 0 && 'text-base-content/60']}>
      {triggerText}
    </span>
  </Select.Trigger>
  <Select.Portal disabled={!portal}>
    <Select.Content
      sideOffset={4}
      style="max-height: min(18rem, var(--bits-select-content-available-height, 18rem))"
      class="menu bg-base-100 rounded-box border-base-300 z-50 w-(--bits-select-anchor-width) min-w-48 flex-nowrap border p-2 shadow-lg"
    >
      <Select.ScrollUpButton class="flex justify-center py-1">
        <ChevronUp class="size-4" aria-hidden="true" />
      </Select.ScrollUpButton>
      <Select.Viewport>
        {#each groups as group, index (index)}
          {#if group.label === undefined}
            {@render optionItems(group.options)}
          {:else}
            <Select.Group class={[index > 0 && 'border-base-300 mt-1 border-t pt-1']}>
              <Select.GroupHeading class="menu-title px-3 py-1">{group.label}</Select.GroupHeading>
              {@render optionItems(group.options)}
            </Select.Group>
          {/if}
        {/each}
      </Select.Viewport>
      <Select.ScrollDownButton class="flex justify-center py-1">
        <ChevronDown class="size-4" aria-hidden="true" />
      </Select.ScrollDownButton>
    </Select.Content>
  </Select.Portal>
{/snippet}

<div {...rest} class={['relative w-full', className]}>
  {#if single}
    <Select.Root
      type="single"
      bind:value={() => value ?? '', setValue}
      {items}
      {disabled}
      {required}
    >
      {@render parts()}
    </Select.Root>
  {:else}
    <Select.Root type="multiple" bind:value={() => values, setValues} {items} {disabled} {required}>
      {@render parts()}
    </Select.Root>
  {/if}
  {#if constrained}
    <!-- Carries the constraint for form validation; the trigger is what a reader reaches. -->
    <input
      tabindex="-1"
      aria-hidden="true"
      required
      value={chosen.join(',')}
      onfocus={() => document.getElementById(triggerId)?.focus()}
      class="pointer-events-none absolute bottom-0 left-1/2 size-px opacity-0"
    />
  {/if}
  {#each posted as entry (entry.value)}
    <input type="hidden" {name} value={entry.value} {disabled} />
  {/each}
</div>
