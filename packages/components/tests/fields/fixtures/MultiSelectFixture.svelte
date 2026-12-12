<script lang="ts">
  import FormField from '../../../src/lib/fields/FormField.svelte';
  import MultiSelect from '../../../src/lib/fields/MultiSelect.svelte';
  import type { FieldOptionInput } from '../../../src/lib/fields/field-types.ts';

  interface Props {
    values?: string[] | undefined;
    type?: 'multiple' | 'single' | undefined;
    value?: string | undefined;
    errors?: readonly string[] | undefined;
    maxShown?: number | undefined;
    options?: readonly FieldOptionInput[] | undefined;
    required?: boolean | undefined;
    readonly?: boolean | undefined;
    /** Called when the wrapping form submits, with what it would post. */
    onSubmitted?: ((data: FormData) => void) | undefined;
  }

  let {
    values = $bindable([]),
    type,
    value = $bindable(),
    errors,
    maxShown,
    options = [
      'Full sun',
      'Part shade',
      'Well-drained',
      'Moist',
      { value: 'Bog', label: 'Bog', disabled: true },
    ],
    required,
    readonly,
    onSubmitted,
  }: Props = $props();
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    onSubmitted?.(new FormData(event.currentTarget));
  }}
>
  <FormField label="Growing conditions" hint="Pick all that apply." {errors} {required}>
    {#snippet children(control)}
      <MultiSelect
        {...control}
        {options}
        {maxShown}
        {readonly}
        name="conditions"
        portal={false}
        {type}
        bind:values
        bind:value
      />
    {/snippet}
  </FormField>
  <button type="submit">Save</button>
</form>
<p data-testid="bound">{type === 'single' ? (value ?? '') : values.join('|')}</p>
