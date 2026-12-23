<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import MockupWindow from '../../lib/media/MockupWindow.svelte';

  const { Story } = defineMeta({
    title: 'Media/MockupWindow',
    component: MockupWindow,
    parameters: {
      docs: {
        description: {
          component: 'A bare desktop window around its content.',
        },
      },
    },
  });
</script>

<Story name="Screenshot">
  {#snippet template()}
    <MockupWindow>
      <img src="https://placehold.co/800x450" alt="The garden planner, showing Bed 4" />
    </MockupWindow>
  {/snippet}
</Story>

<Story name="Live content">
  {#snippet template()}
    <MockupWindow>
      <div class="grid place-content-center gap-2 p-8">
        <p>Bed 4: tomatoes and basil</p>
        <button class="btn btn-primary" type="button">Water now</button>
      </div>
    </MockupWindow>
  {/snippet}
</Story>
