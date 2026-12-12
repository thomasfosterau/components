<!-- `VirtualList` laid out in three lanes by a CSS grid on its list element,
     with a 10 px row gap. The suite loads no Tailwind, so the grid is a
     global rule here. -->
<script lang="ts">
  import VirtualList from '../../../src/lib/data/VirtualList.svelte';
  import type { VirtualListApi } from '../../../src/lib/data/virtual.svelte.ts';

  interface Props {
    count?: number;
    measure?: boolean;
    onApi?: (api: VirtualListApi) => void;
  }

  let { count = 3000, measure = false, onApi }: Props = $props();

  const items = $derived(Array.from({ length: count }, (_, index) => ({ id: index })));
  let api: VirtualListApi | undefined = $state();

  $effect(() => {
    if (api !== undefined) onApi?.(api);
  });
</script>

<VirtualList
  {items}
  key={(entry) => entry.id}
  {measure}
  estimateSize={40}
  label="Specimens"
  listClass="specimen-lanes"
  bind:api
  data-testid="scroller"
  style="height: 400px; width: 600px; overflow: auto"
>
  {#snippet row(entry)}
    <div style:height={measure ? '60px' : undefined}>Specimen {entry.id + 1}</div>
  {/snippet}
</VirtualList>

<style>
  :global(.specimen-lanes) {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    row-gap: 10px;
  }
</style>
