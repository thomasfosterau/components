<script lang="ts">
  import type { LegendItem } from './interaction.ts';

  interface Props {
    label: string;
    labels: ReadonlyMap<string, string>;
    entries: ReadonlyArray<LegendItem>;
    enabled: boolean;
  }

  let { label, labels, entries, enabled }: Props = $props();

  const labelledEntries = $derived(
    entries.map((entry) => ({
      key: entry.key,
      label: labels.get(entry.label) ?? entry.label,
      color: entry.color,
    })),
  );
</script>

{#if enabled}
  <ul aria-label={label} data-chart-legend="">
    {#each labelledEntries as entry (entry.key)}
      <li>
        <span
          aria-hidden="true"
          style:background-color={entry.color}
          style="display: inline-block; width: 0.75rem; height: 0.75rem; margin-right: 0.375rem; border-radius: 9999px; outline: 1px solid CanvasText; forced-color-adjust: none"
        ></span>
        {entry.label}
      </li>
    {/each}
  </ul>
{/if}
