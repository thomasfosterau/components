<!-- @component
Several checkboxes answering one question, inside one `Fieldset`.
-->
<!--
  CheckboxGroup — several checkboxes answering one question, inside one
  `Fieldset`.

  ARIA contract: the `<legend>` names the group and is repeated as focus moves
  between the boxes; each box is named by its own inline label; the group's
  hint and errors are on the `<fieldset>`, so they are read once for the group
  rather than once per box.

  `values` is the list of TICKED values, bindable. It is a plain array rather
  than a `Set` because that is what a form's decoded body and a JSON payload
  both look like, and because Svelte's deep reactivity tracks it.

  `selectAll` adds a parent checkbox (the APG mixed-state pattern) above the
  options, indented under it: ticked when every enabled option is, mixed
  when some are, clear when none are. Activating it cycles mixed → all →
  none → the last mix (or all, when there was none), so a stray press
  doesn't lose a hand-picked selection; a press on an option forgets the
  mix. A disabled option is never changed, ticked or not.

  `variant="cards"` lays the options out as a grid of tiles. Each tile is a
  `<label>` around a native checkbox, so the whole tile toggles it; the box
  is named by the tile's title and described by its description, and a
  ticked tile shows a border, a ring and a check badge, never colour alone.
  With `indicator="hidden"` the box is visually hidden but still focused. It is named by `selectAllLabel`, described by the legend
  like the rest of the group, points `aria-controls` at the options, and has
  no `name`, so it is never submitted.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Checkbox from './Checkbox.svelte';
  import ChoiceCardContent from './ChoiceCardContent.svelte';
  import Fieldset from './Fieldset.svelte';
  import {
    checkboxSize,
    choiceCardClass,
    choiceColumns,
    toFieldOptions,
    type ChoiceCardState,
    type ChoiceColumns,
    type ChoiceIndicator,
    type ChoiceVariant,
    type FieldOption,
    type FieldOptionInput,
    type FieldSize,
  } from './field-types.ts';

  interface Props extends Omit<HTMLAttributes<HTMLFieldSetElement>, 'children'> {
    /** The question the boxes answer. */
    legend: string;
    /** Full options, or bare strings when value and label are the same. */
    options: readonly FieldOptionInput[];
    /**
     * The ticked values.
     * @defaultValue `[]`
     */
    values?: string[] | undefined;
    /** Posted field name; every box shares it, as a multi-value field. */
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
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /** Render a parent checkbox above the options that ticks or clears them all. */
    selectAll?: boolean | undefined;
    /**
     * The parent checkbox's text.
     * @defaultValue `'Select all'`
     */
    selectAllLabel?: string | undefined;
    /**
     * Rows of checkboxes and labels, or a grid of selectable cards.
     * @defaultValue `'list'`
     */
    variant?: ChoiceVariant | undefined;
    /**
     * The `cards` grid's widest column count, or `'auto'` to fill by width.
     * @defaultValue `3`
     */
    columns?: ChoiceColumns | undefined;
    /**
     * Where a card's checkbox sits; `'hidden'` keeps it focusable but unseen.
     * @defaultValue `'end'`
     */
    indicator?: ChoiceIndicator | undefined;
    /** A card's body in place of its title and description; nothing in it may be focusable. */
    card?: Snippet<[FieldOption, ChoiceCardState]> | undefined;
  }

  let {
    legend,
    options,
    values = $bindable([]),
    name,
    hint,
    errors = [],
    required = false,
    requiredLabel = '(required)',
    disabled = false,
    size = 'md',
    selectAll = false,
    selectAllLabel = 'Select all',
    variant = 'list',
    columns = 3,
    indicator = 'end',
    card,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const optionId = (index: number): string => `${uid}-option-${index}`;

  const entries = $derived(toFieldOptions(options));
  const invalid = $derived(errors.length > 0);

  /** The hand-picked selection the parent replaced, restored after "none". */
  let lastMix: readonly string[] | undefined;

  const toggle = (value: string, ticked: boolean): void => {
    lastMix = undefined;
    values = ticked ? [...values, value] : values.filter((entry) => entry !== value);
  };

  /** The options the parent can change: a disabled one is never touched. */
  const changeable = $derived(disabled ? [] : entries.filter((option) => option.disabled !== true));
  const tickedCount = $derived(changeable.filter((option) => values.includes(option.value)).length);
  const allTicked = $derived(changeable.length > 0 && tickedCount === changeable.length);
  const someTicked = $derived(tickedCount > 0 && !allTicked);

  /** Mixed → all → none → the last mix, or all when there was none. */
  const toggleAll = (): void => {
    const own = changeable.map((option) => option.value);
    const ownSet = new Set(own);
    const kept = values.filter((value) => !ownSet.has(value));
    if (someTicked) lastMix = values.filter((value) => ownSet.has(value));
    if (allTicked) values = kept;
    else if (tickedCount === 0 && lastMix !== undefined)
      values = [...kept, ...lastMix.filter((value) => ownSet.has(value))];
    else values = [...kept, ...own];
  };
</script>

{#snippet cardBox(option: FieldOption, index: number)}
  {const titleId = $derived(`${optionId(index)}-title`)}
  {const descriptionId = $derived(`${optionId(index)}-description`)}
  {const checked = $derived(values.includes(option.value))}
  {const off = $derived(disabled || option.disabled === true)}
  {#snippet box()}
    <input
      id={optionId(index)}
      type="checkbox"
      {name}
      value={option.value}
      {checked}
      disabled={off}
      aria-labelledby={titleId}
      aria-describedby={option.description === undefined ? undefined : descriptionId}
      aria-invalid={invalid ? 'true' : undefined}
      class={[
        'checkbox shrink-0',
        checkboxSize[size],
        invalid && 'checkbox-error',
        indicator === 'hidden' && 'sr-only',
      ]}
      onchange={(event) => toggle(option.value, event.currentTarget.checked)}
    />
  {/snippet}
  <label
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
      indicator={box}
      indicatorAtEnd={indicator === 'end'}
    />
  </label>
{/snippet}

{#snippet boxes()}
  {#if variant === 'cards'}
    <div class={['grid gap-3', choiceColumns[columns]]}>
      {#each entries as option, index (option.value)}
        {@render cardBox(option, index)}
      {/each}
    </div>
  {:else}
    {#each entries as option, index (option.value)}
      <Checkbox
        id={optionId(index)}
        label={option.label}
        {name}
        {size}
        {invalid}
        value={option.value}
        disabled={disabled || option.disabled === true}
        checked={values.includes(option.value)}
        onchange={(event) => toggle(option.value, event.currentTarget.checked)}
      />
    {/each}
  {/if}
{/snippet}

<Fieldset {...rest} {legend} {hint} {errors} {required} {requiredLabel}>
  {#if selectAll}
    <Checkbox
      label={selectAllLabel}
      {size}
      disabled={disabled || changeable.length === 0}
      checked={allTicked}
      indeterminate={someTicked}
      aria-controls={entries.map((_, index) => optionId(index)).join(' ')}
      onchange={toggleAll}
    />
    <div class="ms-6 flex flex-col">{@render boxes()}</div>
  {:else}
    {@render boxes()}
  {/if}
</Fieldset>
