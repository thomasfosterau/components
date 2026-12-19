<script lang="ts">
  import type { ResolvedScale } from '@thomasfosterau/charts/core';
  import { NEUTRAL_CHART_COLOR } from './palette.ts';

  interface Props {
    scale: ResolvedScale | undefined;
    label: string;
    labels: ReadonlyMap<string, string>;
  }

  let { scale, label, labels }: Props = $props();

  const entries = $derived(
    scale?.kind === 'ordinal'
      ? scale.domain.map((value) => {
          const key = String(value);
          const color = scale.apply(value);
          return {
            key,
            label: labels.get(key) ?? key,
            color: typeof color === 'string' ? color : NEUTRAL_CHART_COLOR,
          };
        })
      : [],
  );
</script>

{#if entries.length > 0}
  <ul aria-label={label} data-chart-legend="">
    {#each entries as entry (entry.key)}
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
