<script lang="ts">
  import type { DataTable } from '@thomasfosterau/charts/core';
  import { tableCaption } from '@thomasfosterau/charts/core';

  interface Props {
    table: DataTable;
    style: string | undefined;
    label: string;
    layerLabel: string;
    captionOverride: string | undefined;
  }

  let { table, style, label, layerLabel, captionOverride }: Props = $props();
  const caption = $derived(captionOverride ?? tableCaption(table, layerLabel) ?? label);
</script>

<table {style} data-chart-table="">
  <caption>{caption}</caption>
  <thead>
    <tr>
      {#each table.columns as column (column.derived ?? column.channels.join())}
        <th scope="col">{column.header}</th>
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each table.rows as row, index (index)}
      <tr>
        {#each row as cell, column (column)}
          {#if table.rowHeader === true && column === 0}
            <th scope="row">{cell}</th>
          {:else}
            <td>{cell}</td>
          {/if}
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
