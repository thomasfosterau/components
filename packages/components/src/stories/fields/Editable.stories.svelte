<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Editable from '../../lib/fields/Editable.svelte';

  const { Story } = defineMeta({
    title: 'Fields/Editable',
    component: Editable,
    parameters: {
      docs: {
        description: {
          component:
            'Rename in place: text plus an edit button that opens an input. Enter saves, Escape cancels, and the shown value is whatever `onSubmit` resolved to. A throw keeps the editor open and says why.',
        },
      },
    },
  });

  const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
</script>

<script lang="ts">
  let name = $state('Back garden');
  let notes = $state('Raised beds along the north fence.');
</script>

<Story name="As a heading" asChild>
  <Editable
    label="Garden name"
    bind:value={name}
    onSubmit={async (next) => {
      await wait(500);
      if (next.trim() === '') throw new Error('A garden needs a name.');
      return next.trim();
    }}
  >
    {#snippet preview(text)}<h2 class="text-2xl font-semibold">{text}</h2>{/snippet}
  </Editable>
</Story>

<Story name="Multiline" asChild>
  <Editable label="Notes" multiline bind:value={notes} onSubmit={async (next) => next} />
</Story>
