<!-- `VirtualTable` against a real 400 px scroller; the suite loads no CSS,
     so the height is inline. -->
<script lang="ts">
  import VirtualTable from '../../../src/lib/data/VirtualTable.svelte';

  interface Props {
    count?: number;
    total?: number;
    measure?: boolean;
  }

  let { count = 10_000, total, measure = false }: Props = $props();

  const items = $derived(
    Array.from({ length: count }, (_, index) => ({
      id: index,
      taxon: `Taxon ${index + 1}`,
      count: index % 9,
    })),
  );
</script>

<VirtualTable
  {items}
  {total}
  {measure}
  key={(entry) => entry.id}
  label="Observations"
  columns={2}
  estimateSize={40}
  data-testid="scroller"
  style="height: 400px"
>
  {#snippet head()}
    <th scope="col">Taxon</th>
    <th scope="col">Count</th>
  {/snippet}
  {#snippet row(entry)}
    <td><a href="/taxa/{entry.id}">{entry.taxon}</a></td>
    <td style:height={measure ? `${30 + (entry.id % 5) * 10}px` : undefined}>{entry.count}</td>
  {/snippet}
</VirtualTable>
