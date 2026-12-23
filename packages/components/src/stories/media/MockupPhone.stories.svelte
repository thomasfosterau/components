<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import MockupPhone from '../../lib/media/MockupPhone.svelte';

  const { Story } = defineMeta({
    title: 'Media/MockupPhone',
    component: MockupPhone,
    parameters: {
      docs: {
        description: {
          component: 'A phone around a screen, with the frame in theme tokens.',
        },
      },
    },
  });
</script>

<Story name="Screenshot">
  {#snippet template()}
    <MockupPhone>
      <img src="https://placehold.co/390x844" alt="The garden planner, showing Bed 4" />
    </MockupPhone>
  {/snippet}
</Story>

<Story name="Live content">
  {#snippet template()}
    <MockupPhone>
      <div class="grid place-content-center gap-2 p-8">
        <p>Bed 4: tomatoes and basil</p>
        <button class="btn btn-primary" type="button">Water now</button>
      </div>
    </MockupPhone>
  {/snippet}
</Story>
