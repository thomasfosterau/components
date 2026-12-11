<!-- Two natively validated fields in a form that lets the browser check them. -->
<script lang="ts">
  import Form from '../../../src/lib/forms/Form.svelte';
  import FormField from '../../../src/lib/fields/FormField.svelte';
  import TextInput from '../../../src/lib/fields/TextInput.svelte';

  interface Props {
    errors?: readonly string[] | undefined;
    validate?: boolean | undefined;
  }

  let { errors, validate = true }: Props = $props();
  let submitted = $state(false);
</script>

<Form
  novalidate={false}
  onsubmit={(event) => {
    event.preventDefault();
    submitted = true;
  }}
>
  <FormField label="Name" {validate}>
    {#snippet children(control)}
      <TextInput {...control} />
    {/snippet}
  </FormField>
  <FormField label="Email" {errors} {validate} required>
    {#snippet children(control)}
      <TextInput {...control} type="email" />
    {/snippet}
  </FormField>
  <FormField label="Phone" {validate} required>
    {#snippet children(control)}
      <TextInput {...control} type="tel" />
    {/snippet}
  </FormField>
  <button type="submit">Send</button>
</Form>
<output data-testid="submitted">{submitted ? 'yes' : 'no'}</output>
