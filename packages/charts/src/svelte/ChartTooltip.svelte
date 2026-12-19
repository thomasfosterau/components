<script lang="ts">
  import type { ChartPoint } from './interaction.ts';

  interface Props {
    point: ChartPoint | undefined;
  }

  let { point }: Props = $props();
</script>

{#if point}
  <div role="tooltip" aria-live="polite" data-chart-tooltip="">
    <table>
      <thead>
        <tr>
          {#each point.headers as header (header)}<th scope="col">{header}</th>{/each}
        </tr>
      </thead>
      <tbody>
        <tr data-chart-tooltip-row="">
          {#each point.cells as cell, index (index)}<td>{cell}</td>{/each}
        </tr>
      </tbody>
    </table>
  </div>
{/if}
