<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import MockupBrowser from '../../lib/media/MockupBrowser.svelte';

  const { Story } = defineMeta({
    title: 'Media/MockupBrowser',
    component: MockupBrowser,
    parameters: {
      docs: {
        description: {
          component:
            'A browser window around a screenshot or a live demo. The address bar is decoration, never an input.',
        },
      },
    },
  });
</script>

<Story name="Screenshot">
  {#snippet template()}
    <MockupBrowser url="garden.example/beds/4">
      <img src="https://placehold.co/800x450" alt="The garden planner, showing Bed 4" />
    </MockupBrowser>
  {/snippet}
</Story>

<Story name="Live content">
  {#snippet template()}
    <MockupBrowser url="garden.example/beds/4">
      <div class="grid place-content-center gap-2 p-8">
        <p>Bed 4: tomatoes and basil</p>
        <button class="btn btn-primary" type="button">Water now</button>
      </div>
    </MockupBrowser>
  {/snippet}
</Story>
