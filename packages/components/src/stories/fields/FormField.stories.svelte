<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import FormField from '../../lib/fields/FormField.svelte';
  import Form from '../../lib/forms/Form.svelte';
  import Button from '../../lib/ui/Button.svelte';
  import TextInput from '../../lib/fields/TextInput.svelte';
  import Textarea from '../../lib/fields/Textarea.svelte';

  const { Story } = defineMeta({
    title: 'Fields/FormField',
    component: FormField,
    parameters: {
      docs: {
        description: {
          component:
            'The label + hint + errors frame around one control. It derives `hintId` and `errorId` from a single `id` and hands the control a `FieldControl` to spread, so `for`, `aria-describedby` and `aria-invalid` cannot drift apart. `errors` is a list: a field that fails three rules says three things.',
        },
      },
    },
  });
</script>

<Story name="Label only" asChild>
  <FormField label="Scientific name">
    {#snippet children(control)}
      <TextInput {...control} value="Rosa canina" />
    {/snippet}
  </FormField>
</Story>

<Story name="With a hint" asChild>
  <FormField label="Scientific name" hint="Genus and species, as published.">
    {#snippet children(control)}
      <TextInput {...control} value="Rosa canina" />
    {/snippet}
  </FormField>
</Story>

<Story name="Required" asChild>
  <FormField label="Scientific name" hint="Genus and species, as published." required>
    {#snippet children(control)}
      <TextInput {...control} value="" placeholder="Rosa canina" />
    {/snippet}
  </FormField>
</Story>

<Story name="One error" asChild>
  <FormField label="Scientific name" errors={['That name is already recorded.']}>
    {#snippet children(control)}
      <TextInput {...control} value="Rosa canina" />
    {/snippet}
  </FormField>
</Story>

<Story name="Several errors, with a hint" tags={['vrt']} asChild>
  <FormField
    label="Notes"
    hint="Anything a later reader would want to know."
    errors={['Keep this under 500 characters.', 'Links must be absolute.']}
  >
    {#snippet children(control)}
      <Textarea {...control} value="See http://example" />
    {/snippet}
  </FormField>
</Story>

<Story name="A control `<label for>` cannot name" asChild>
  <!-- A role-based control points `aria-labelledby` at `labelId`; a click on the label focuses it. -->
  <FormField label="Hours of sun" hint="Use the arrow keys once focused.">
    {#snippet children(control)}
      <div
        id={control.id}
        role="slider"
        tabindex="0"
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy === '' ? undefined : control.describedBy}
        aria-valuemin={0}
        aria-valuemax={12}
        aria-valuenow={6}
        class="badge badge-outline focus-visible:outline-primary focus-visible:outline-2"
      >
        6 hours
      </div>
    {/snippet}
  </FormField>
</Story>

<!-- No client schema: the browser's own checks, shown through FieldErrors once a field is left or the form submitted. -->
<Story name="Native validation" asChild>
  <Form
    novalidate={false}
    onsubmit={(event) => event.preventDefault()}
    class="flex max-w-sm flex-col gap-2"
  >
    <FormField label="Name" required validate>
      {#snippet children(control)}
        <TextInput {...control} autocomplete="name" />
      {/snippet}
    </FormField>
    <FormField label="Email" required validate>
      {#snippet children(control)}
        <TextInput {...control} type="email" autocomplete="email" />
      {/snippet}
    </FormField>
    <Button type="submit" tone="primary">Sign up</Button>
  </Form>
</Story>
