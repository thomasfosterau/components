<script lang="ts">
  import type { ChartDocument } from '@thomasfosterau/charts';
  import type { ChartContext, DataTable, TreeOutlineNode } from '@thomasfosterau/charts/core';
  import { outlineText, VISUALLY_HIDDEN_STYLE } from '@thomasfosterau/charts/core';
  import type { SVGAttributes } from 'svelte/elements';
  import ChartLegend from './ChartLegend.svelte';
  import ChartPlot from './ChartPlot.svelte';
  import ChartTable from './ChartTable.svelte';

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, 'viewBox'> {
    spec: ChartDocument;
    context: ChartContext;
    tables: ReadonlyArray<DataTable>;
    description: string;
    legendLabel: string;
    labels: ReadonlyMap<string, string>;
    formatValue: (value: number) => string;
    showTable: boolean;
    tableLabel: string;
    layerLabel: string;
    captionOverride: string | undefined;
  }

  let {
    spec,
    context,
    tables,
    description,
    legendLabel,
    labels,
    formatValue,
    showTable,
    tableLabel,
    layerLabel,
    captionOverride,
    class: className,
    ...rest
  }: Props = $props();

  const title = $derived(spec.config?.title);
  const geometry = $derived(context.geometry);
</script>

{#if description !== ''}<p data-chart-description="">{description}</p>{/if}
<ChartLegend scale={context.scales.color} label={legendLabel} {labels} />
<ChartPlot
  {context}
  {title}
  label={title || tableLabel}
  {labels}
  {formatValue}
  {...rest}
  class={className}
/>
{#if geometry.mark === 'tree'}
  <div style={VISUALLY_HIDDEN_STYLE} data-chart-outline="">
    {@render outlineList(geometry.outline)}
  </div>
{/if}
{#each tables as table, index (index)}
  <ChartTable
    {table}
    style={showTable ? undefined : VISUALLY_HIDDEN_STYLE}
    label={tableLabel}
    {layerLabel}
    {captionOverride}
  />
{/each}

{#snippet outlineList(nodes: ReadonlyArray<TreeOutlineNode>)}
  <ul>
    {#each nodes as node (node.id)}
      <li>
        {outlineText(node)}
        {#if node.children.length > 0}{@render outlineList(node.children)}{/if}
      </li>
    {/each}
  </ul>
{/snippet}
