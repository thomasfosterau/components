<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import ScrollRegion from '../../lib/layout/ScrollRegion.svelte';

  const { Story } = defineMeta({ title: 'Layout/ScrollRegion', component: ScrollRegion });

  const notes = Array.from({ length: 30 }, (_, index) => `Release note ${index + 1}`);
</script>

<Story name="Overflowing: a named Tab stop" asChild>
  <ScrollRegion label="Release notes" class="bg-base-200 rounded-box h-48 w-72 p-3">
    <ul class="space-y-1">
      {#each notes as note (note)}
        <li>{note}</li>
      {/each}
    </ul>
  </ScrollRegion>
</Story>

<Story name="Fits: a plain box" asChild>
  <ScrollRegion label="Release notes" class="bg-base-200 rounded-box h-48 w-72 p-3">
    <p>Only one note this week.</p>
  </ScrollRegion>
</Story>

<Story name="Edge fade from the overflow variables" asChild>
  <ScrollRegion
    label="Release notes"
    class="bg-base-200 rounded-box h-48 w-72 p-3 [mask-image:linear-gradient(to_bottom,transparent,black_min(2rem,var(--scroll-area-overflow-y-start)),black_calc(100%-min(2rem,var(--scroll-area-overflow-y-end))),transparent)]"
  >
    <ul class="space-y-1">
      {#each notes as note (note)}
        <li>{note}</li>
      {/each}
    </ul>
  </ScrollRegion>
</Story>
