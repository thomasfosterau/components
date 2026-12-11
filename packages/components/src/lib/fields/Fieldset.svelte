<!-- @component
The `FormField` frame — legend, hint, errors — for a group of controls rather than one.
-->
<!--
  Fieldset — the same frame as `FormField`, for a GROUP of controls rather
  than one.

  A group of related checkboxes or radios is a `<fieldset>` with a `<legend>`,
  not a label pointing at one input: there is no single control for a `for`
  attribute to name, and the legend is what assistive technology repeats as it
  moves between the members. So the hint and the errors hang off the
  `<fieldset>` itself through `aria-describedby`. There is no `aria-invalid`:
  the implicit `group` role does not support it, so the invalid state is a
  `data-invalid` hook for styling and the error region is what announces it.

  The `children` snippet receives a `FieldsetControl`, the `<legend>`'s id as
  `labelId`, for a role-based control inside the group to point
  `aria-labelledby` at.

  `CheckboxGroup` is built on this. `RadioGroup` is not — bits-ui's radio
  group renders its own `role="radiogroup"` element, and a role inside a
  `<fieldset>` would be named by nothing, so it names itself from a heading it
  renders instead. That is the one place the two frames diverge.

  One value or several fields: both. `hint` and `errors` belong to the
  group's own value (which boxes are ticked). For a section of separate
  fields ("Billing details": company, tax id), leave them unset and put a
  `FormField` per field inside; each keeps its own label and errors.

  `disabled` is the native attribute, so every form control inside, at any
  depth and in nested fieldsets, is disabled by the browser and left out of
  a submission; controls that read it themselves (`Dropzone`'s drops) do
  too.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import FieldErrors from './FieldErrors.svelte';
  import type { FieldsetControl } from './field-types.ts';

  interface Props extends Omit<HTMLAttributes<HTMLFieldSetElement>, 'children'> {
    /** The group's `<legend>`; names every control inside it. */
    legend: string;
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
    /**
     * Disable every control inside, nested fieldsets included (the native `<fieldset disabled>`).
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /** The grouped controls; receives the legend's id as `labelId`. */
    children: Snippet<[FieldsetControl]>;
  }

  let {
    legend,
    hint,
    errors = [],
    required = false,
    requiredLabel = '(required)',
    disabled = false,
    children,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const labelId = `${uid}-legend`;
  const hintId = `${uid}-hint`;
  const errorId = `${uid}-error`;
  const invalid = $derived(errors.length > 0);

  const describedBy = $derived(
    [hint === undefined ? '' : hintId, invalid ? errorId : '']
      .filter((part) => part !== '')
      .join(' '),
  );
</script>

<fieldset
  {...rest}
  aria-describedby={describedBy === '' ? undefined : describedBy}
  {disabled}
  data-invalid={invalid ? '' : undefined}
  class={['fieldset', className]}
>
  <legend class="fieldset-legend" id={labelId}>
    {legend}
    {#if required}
      <span class="text-error" aria-hidden="true">*</span>
      <span class="sr-only">{requiredLabel}</span>
    {/if}
  </legend>
  {@render children({ labelId })}
  {#if hint !== undefined}
    <p class="fieldset-label" id={hintId}>{hint}</p>
  {/if}
  <FieldErrors {errors} id={errorId} />
</fieldset>
