<!-- @component
One choice from a short, known list, on native radios.
-->
<!--
  Ra<!--
  RadioGroup — one choice from a short, known list, on native
  `<input type="radio">`s.

  The group is ONE tab stop (a roving tabindex on the chosen radio, or the
  first enabled one), and the arrow keys move within it and wrap, in both
  orientations as native radios do, following `DirectionProvider` for ← / →.
  The arrows are handled here rather than left to the browser so a read-only
  option can take focus without being picked, and so the group behaves the
  same without a `name` (unnamed native radios are each their own group).
  Enter never picks, as with any native radio.

  ARIA contract: a `role="radiogroup"` around native radios, with
  `aria-orientation`. A `role` element cannot be named by a `<legend>` — the
  legend names the `<fieldset>`, which is a different node — so the group
  renders its question as a heading-ish `<span>` and points `aria-labelledby`
  at it. That is why this is the one field group NOT built on `Fieldset`, and
  the hint and errors hang off the radiogroup element itself through
  `aria-describedby`. It is a whole frame (question, hint, errors), not a
  control a `FormField` wraps, so it keeps its own `legend` rather than
  taking a `FieldControl`'s `labelId`: inside a `FormField` it would render
  two labels. `readOnly` sets `aria-readonly` on the group; a press on a
  read-only radio is cancelled, so the browser keeps the previous choice.

  `variant="cards"` lays the options out as a grid of tiles: each tile is a
  `<label>` around its radio, named by its title (`aria-labelledby`) and
  described by its description, and its checked state is a border, a ring
  and a check badge, never colour alone. A tile is a label, so nothing
  focusable may go inside one; in development the group warns if it does.
-->
<script lang="ts">
  import { DEV } from 'esm-env';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import ChoiceCardContent from './ChoiceCardContent.svelte';
  import FieldErrors from './FieldErrors.svelte';
  import { moveRadioFocus, radioTabStop } from './radio-keys.ts';
  import {
    choiceCardClass,
    choiceColumns,
    toFieldOptions,
    type ChoiceCardState,
    type ChoiceColumns,
    type ChoiceIndicator,
    type ChoiceVariant,
    type FieldOption,
    type FieldOptionInput,
  } from './field-types.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The question the options answer; names the group. */
    legend: string;
    /** Full options, or bare strings when value and label are the same. */
    options: readonly FieldOptionInput[];
    /**
     * The chosen value; empty string when nothing is chosen.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /**
     * Lay the options out in a column or a row.
     * @defaultValue `'vertical'`
     */
    orientation?: 'vertical' | 'horizontal' | undefined;
    /** Posted field name, shared by every radio. */
    name?: string | undefined;
    /** Guidance rendered under the legend. */
    hint?: string | undefined;
    /**
     * Validation messages; any at all marks the group invalid.
     * @defaultValue `[]`
     */
    errors?: readonly string[] | undefined;
    /** Marks the group required and reads `requiredLabel` after the legend. */
    required?: boolean | undefined;
    /**
     * Read out after the legend when `required`.
     * @defaultValue `'(required)'`
     */
    requiredLabel?: string | undefined;
    /** Disables every option. */
    disabled?: boolean | undefined;
    /**
     * The arrow keys still move focus, but nothing can be picked; announced
     * with `aria-readonly`. An option's own `readOnly` does the same for it alone.
     * @defaultValue `false`
     */
    readOnly?: boolean | undefined;
    /**
     * Rows of markers and labels, or a grid of selectable cards.
     * @defaultValue `'list'`
     */
    variant?: ChoiceVariant | undefined;
    /**
     * The `cards` grid's widest column count, or `'auto'` to fill by width.
     * @defaultValue `3`
     */
    columns?: ChoiceColumns | undefined;
    /**
     * Where a card's radio marker sits.
     * @defaultValue `'end'`
     */
    indicator?: ChoiceIndicator | undefined;
    /** A card's body in place of its title and description; nothing in it may be focusable. */
    card?: Snippet<[FieldOption, ChoiceCardState]> | undefined;
  }

  let {
    legend,
    options,
    value = $bindable(''),
    orientation = 'vertical',
    name,
    hint,
    errors = [],
    required = false,
    requiredLabel = '(required)',
    disabled = false,
    readOnly = false,
    variant = 'list',
    columns = 3,
    indicator = 'end',
    card,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const legendId = `${uid}-legend`;
  const hintId = `${uid}-hint`;
  const errorId = `${uid}-error`;

  const entries = $derived(toFieldOptions(options));
  const invalid = $derived(errors.length > 0);
  const describedBy = $derived(
    [hint === undefined ? '' : hintId, invalid ? errorId : '']
      .filter((part) => part !== '')
      .join(' '),
  );
  const cards = $derived(variant === 'cards');
  const layout = $derived.by(() => {
    if (cards) return ['grid gap-3', choiceColumns[columns]];
    return ['flex gap-3', orientation === 'horizontal' ? 'flex-row flex-wrap' : 'flex-col'];
  });

  const readOnlyValues = $derived(
    new Set(entries.filter((option) => option.readOnly === true).map((option) => option.value)),
  );
  const canPick = (option: FieldOption): boolean => !readOnly && !readOnlyValues.has(option.value);

  const tabStop = $derived(radioTabStop(entries, value));

  const components = getComponentsContext();

  /** The arrows move focus and pick, except onto a read-only option. */
  const onkeydown = (event: KeyboardEvent): void => {
    const next = moveRadioFocus(event, root, readingDirection(components, root ?? undefined));
    if (next === undefined) return;
    const option = entries.find((entry) => entry.value === next.value);
    if (option !== undefined && canPick(option)) value = option.value;
  };

  /** A press on a read-only radio is cancelled, so the browser keeps the previous choice. */
  const guard = (event: MouseEvent, option: FieldOption): void => {
    if (!canPick(option)) event.preventDefault();
  };

  const FOCUSABLE =
    'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

  let root: HTMLElement | null = $state(null);

  $effect(() => {
    if (
      !DEV ||
      !cards ||
      root?.querySelector(`[data-choice-card] :is(${FOCUSABLE}):not([type="radio"])`) == null
    )
      return;
    // A tile is a radio button, and interactive elements cannot nest: the
    // inner control would be unreachable by keyboard and confuse a screen reader.
    console.warn(
      '[RadioGroup] A card holds a focusable element. Nothing inside a choice card may be interactive.',
    );
  });
</script>

{#snippet radio(option: FieldOption, extra: Record<string, unknown>)}
  <input
    {...extra}
    type="radio"
    {name}
    value={option.value}
    checked={value === option.value}
    disabled={disabled || option.disabled === true}
    required={required && name !== undefined}
    tabindex={option.value === tabStop ? 0 : -1}
    onclick={(event) => guard(event, option)}
    onchange={() => (value = option.value)}
  />
{/snippet}

{#snippet cardItem(option: FieldOption, index: number)}
  {const titleId = $derived(`${uid}-card-${index}`)}
  {const descriptionId = $derived(`${uid}-card-${index}-description`)}
  {const off = $derived(disabled || option.disabled === true)}
  {const checked = $derived(value === option.value)}
  {#snippet marker()}
    {@render radio(option, {
      'aria-labelledby': titleId,
      'aria-describedby': option.description === undefined ? undefined : descriptionId,
      class: ['radio radio-primary radio-xs shrink-0', indicator === 'hidden' && 'sr-only'],
    })}
  {/snippet}
  <label
    data-choice-card=""
    class={[
      choiceCardClass,
      'has-[:checked]:border-primary has-[:checked]:ring-primary has-[:focus-visible]:outline-primary has-[:checked]:ring-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
      'forced-colors:has-[:checked]:border-2 forced-colors:has-[:checked]:border-[Highlight]',
      off && 'cursor-not-allowed opacity-50',
    ]}
  >
    <ChoiceCardContent
      {option}
      state={{ checked, disabled: off }}
      {titleId}
      {descriptionId}
      {card}
      indicator={marker}
      indicatorAtEnd={indicator === 'end'}
    />
  </label>
{/snippet}

<div {...rest} class={['fieldset', className]}>
  <span id={legendId} class="fieldset-legend">
    {legend}
    {#if required}
      <span class="text-error" aria-hidden="true">*</span>
      <span class="sr-only">{requiredLabel}</span>
    {/if}
  </span>
  <!-- Focus lives on the radios; the group only hears their arrow keys. -->
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div
    bind:this={root}
    role="radiogroup"
    aria-labelledby={legendId}
    aria-orientation={orientation}
    aria-describedby={describedBy === '' ? undefined : describedBy}
    aria-invalid={invalid ? 'true' : undefined}
    aria-required={required ? 'true' : undefined}
    aria-readonly={readOnly ? 'true' : undefined}
    data-orientation={orientation}
    {onkeydown}
    class={layout}
  >
    {#each entries as option, index (option.value)}
      {#if cards}
        {@render cardItem(option, index)}
      {:else}
        {const off = $derived(disabled || option.disabled === true)}
        <label
          class={[
            'rounded-field flex cursor-pointer items-center gap-3 text-left',
            off && 'cursor-not-allowed opacity-50',
          ]}
        >
          {@render radio(option, { class: 'radio radio-primary radio-xs' })}
          <span>{option.label}</span>
        </label>
      {/if}
    {/each}
  </div>
  {#if hint !== undefined}
    <p class="fieldset-label" id={hintId}>{hint}</p>
  {/if}
  <FieldErrors {errors} id={errorId} />
</div>
