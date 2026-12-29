<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Form from '../../lib/forms/Form.svelte';
  import FormField from '../../lib/fields/FormField.svelte';
  import TextInput from '../../lib/fields/TextInput.svelte';
  import Button from '../../lib/ui/Button.svelte';

  const { Story } = defineMeta({
    title: 'Forms/Form',
    component: Form,
    parameters: {
      docs: {
        description: {
          component:
            'A `<form>` that, after a submit, moves focus to the first control marked `aria-invalid="true"` and selects its text. Suits a short form; a long one wants `ErrorSummary`.',
        },
      },
    },
  });
</script>

<script lang="ts">
  let name = $state('');
  let email = $state('');
  let errors = $state<{ name: string[]; email: string[] }>({ name: [], email: [] });

  const validate = (event: SubmitEvent): void => {
    event.preventDefault();
    errors = {
      name: name.trim() === '' ? ['Enter the plant’s name.'] : [],
      email: email.includes('@') ? [] : ['Enter an email address, like ana@example.com.'],
    };
  };
</script>

<Story name="Focus the first invalid field" asChild>
  <Form aria-label="Add a plant" class="flex max-w-sm flex-col gap-3" onsubmit={validate}>
    <FormField label="Plant name" errors={errors.name}>
      {#snippet children(control)}<TextInput {...control} name="name" bind:value={name} />{/snippet}
    </FormField>
    <FormField label="Email" errors={errors.email}>
      {#snippet children(control)}
        <TextInput {...control} name="email" bind:value={email} />
      {/snippet}
    </FormField>
    <Button type="submit">Add plant</Button>
  </Form>
</Story>
