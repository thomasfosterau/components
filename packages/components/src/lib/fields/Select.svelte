<!-- @component
A native `<select>` in daisyUI styling over a list of options, with an optional placeholder and `FieldControl` wiring.
-->
<!--
  Select — a native `<select>` in daisyUI `select` styling over a list of
  options, with a bindable `value`, an optional placeholder option (disabled,
  selected while `value` is empty) and the `FieldControl` wiring.

  Native, not bits-ui, and deliberately: a native select is keyboard-complete
  and typeahead-complete without a line of script, and on a phone it opens the
  platform picker. The rich alternative is `Combobox`, which exists for the
  case a select genuinely cannot serve — a list too long to scroll, or one
  that has to be fetched.

  ARIA contract: the platform's. `describedBy` and `invalid` are the only
  attributes added.

  The placeholder is disabled by default: a required choice should not offer
  "nothing" as an answer. `clearable` keeps it selectable instead, for an
  optional field whose value has to be clearable back to `''` on edit; the
  form then submits the empty string. It applies only with a `placeholder`,
  so the blank choice always has a visible name.

  Where the browser has customizable select, daisyUI's `select` switches to
  `appearance: base-select`, so the open list is a themed picker rather than
  the platform's; elsewhere it is the native list. `option` adds rich
  content to each option for those browsers (an icon, a swatch): the others
  show the option's `label`. An option is named by its text, and
  `aria-hidden` doesn't remove text from it, so the content's only text
  should be the label: draw anything else as an image or an empty box.

  Options with a `group` are listed under an `<optgroup>` of that label.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import {
    groupFieldOptions,
    selectSize,
    toFieldOptions,
    type FieldOption,
    type FieldOptionInput,
    type FieldSize,
  } from './field-types.ts';

  interface Props extends Omit<HTMLSelectAttributes, 'value' | 'size'> {
    /** Full options, or bare strings when value and label are the same. */
    options: readonly FieldOptionInput[];
    /**
     * The selected option’s value; `''` selects the placeholder. Bindable.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /** First option, shown while nothing is selected; disabled unless `clearable`. */
    placeholder?: string | undefined;
    /**
     * Keep the placeholder selectable, so an optional value can be cleared
     * back to `''`. Needs `placeholder`.
     * @defaultValue `false`
     */
    clearable?: boolean | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /** `FieldControl`: the field is in error — sets `aria-invalid` and the error style. */
    invalid?: boolean | undefined;
    /**
     * `FieldControl`: space-separated ids for `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the visible label's id. Not used — this control is
     * labelable, so the `FormField`'s `<label for>` already names it; taken
     * here so a spread `FieldControl` does not leak it as an attribute.
     */
    labelId?: string | undefined;
    /**
     * Each option's content where the browser has customizable select; the
     * others show its `label`. Its text is the option's name, so keep it to
     * the label and draw anything else without text (an icon, a swatch).
     */
    option?: Snippet<[FieldOption]> | undefined;
  }

  let {
    options,
    value = $bindable(''),
    placeholder,
    clearable = false,
    size = 'md',
    invalid = false,
    describedBy = '',
    labelId: _labelId,
    option: optionContent,
    class: className,
    ...rest
  }: Props = $props();

  const groups = $derived(groupFieldOptions(toFieldOptions(options)));
</script>

{#snippet optionList(list: readonly FieldOption[])}
  {#each list as option (option.value)}
    <option
      value={option.value}
      disabled={option.disabled === true}
      label={optionContent === undefined ? undefined : option.label}
    >
      {#if optionContent}
        {@render optionContent(option)}
      {:else}
        {option.label}
      {/if}
    </option>
  {/each}
{/snippet}

<select
  {...rest}
  bind:value
  aria-invalid={invalid ? 'true' : undefined}
  aria-describedby={describedBy === '' ? undefined : describedBy}
  class={['select w-full', selectSize[size], invalid && 'select-error', className]}
>
  {#if placeholder !== undefined}
    <option value="" disabled={!clearable}>{placeholder}</option>
  {/if}
  {#each groups as group, index (index)}
    {#if group.label === undefined}
      {@render optionList(group.options)}
    {:else}
      <optgroup label={group.label}>{@render optionList(group.options)}</optgroup>
    {/if}
  {/each}
</select>
