<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Watermark from '../../lib/ui/Watermark.svelte';

  const { Story } = defineMeta({
    title: 'UI/Watermark',
    component: Watermark,
    parameters: {
      docs: {
        description: {
          component:
            'A faint, repeated mark that shows a status ("Draft", "Sample") behind or over its content, and prints. The status is also visually hidden text, so a screen reader hears it. It is a status indicator, not access control.',
        },
      },
    },
  });

  const logo =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="24" cy="24" r="20" fill="black"/></svg>',
    );
</script>

<Story name="Draft plan">
  {#snippet template()}
    <Watermark content="DRAFT" class="rounded-box bg-base-100 p-6">
      <h2 class="text-lg font-semibold">Bed 4 planting plan</h2>
      <p>Tomatoes along the north edge, basil between them, marigolds at the corners.</p>
      <a class="link" href="#bed-4">See last year's plan</a>
    </Watermark>
  {/snippet}
</Story>

<Story name="Confidential export">
  {#snippet template()}
    <Watermark
      content={['Confidential', 'ada@example.org, 23 Dec']}
      statusLabel="Confidential, exported for ada@example.org on 23 December"
      layer="over"
      class="rounded-box bg-base-100 p-6"
    >
      <h2 class="text-lg font-semibold">Harvest report</h2>
      <p>14 kg of tomatoes, 2 kg of basil and 40 marigold heads, from 1 March to 30 November.</p>
    </Watermark>
  {/snippet}
</Story>

<Story name="Image mark">
  {#snippet template()}
    <Watermark content="Sample" image={logo} gap={[96, 96]} class="rounded-box bg-base-100 p-6">
      <h2 class="text-lg font-semibold">Certificate of completion</h2>
      <p>A sample certificate, for previewing the layout.</p>
    </Watermark>
  {/snippet}
</Story>

<Story name="Not printed">
  {#snippet template()}
    <Watermark content="Preview" print={false} class="rounded-box bg-base-100 p-6">
      <p>This mark shows on screen and is left out of print.</p>
    </Watermark>
  {/snippet}
</Story>
