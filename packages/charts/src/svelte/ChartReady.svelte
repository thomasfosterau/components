<script lang="ts">
  import type { ChartDocument } from '@thomasfosterau/charts';
  import type {
    ChartContext,
    DataRows,
    DataTable,
    TreeOutlineNode,
  } from '@thomasfosterau/charts/core';
  import { outlineText, VISUALLY_HIDDEN_STYLE } from '@thomasfosterau/charts/core';
  import type { SVGAttributes } from 'svelte/elements';
  import ChartLegend from './ChartLegend.svelte';
  import ChartPlot from './ChartPlot.svelte';
  import ChartTable from './ChartTable.svelte';
  import { chartPoints, hasColorChannel, legendItems } from './interaction.ts';

  type Datum = DataRows[number];

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, 'viewBox'> {
    spec: ChartDocument;
    context: ChartContext;
    tables: ReadonlyArray<DataTable>;
    data: DataRows | undefined;
    description: string;
    legendLabel: string;
    labels: ReadonlyMap<string, string>;
    formatValue: (value: number) => string;
    showTable: boolean;
    tableLabel: string;
    layerLabel: string;
    captionOverride: string | undefined;
    interactive: boolean;
    onSelect: ((datum: Datum) => void) | undefined;
  }

  let {
    spec,
    context,
    tables,
    data,
    description,
    legendLabel,
    labels,
    formatValue,
    showTable,
    tableLabel,
    layerLabel,
    captionOverride,
    interactive,
    onSelect,
    class: className,
    ...rest
  }: Props = $props();

  let activeIndex = $state(-1);
  let focused = $state(false);

  const title = $derived(spec.config?.title);
  const geometry = $derived(context.geometry);
  const interaction = $derived({
    points: interactive ? chartPoints(spec, context, tables, data) : [],
    legend: legendItems(spec, context, tables, data),
    legendEnabled: hasColorChannel(spec),
    tooltip: spec.config?.tooltip !== false,
  });

  function hover(index: number): void {
    if (!interactive) return;
    if (index >= 0) activeIndex = index;
    else if (!focused) activeIndex = -1;
  }

  function focusChange(value: boolean): void {
    if (!interactive) return;
    focused = value;
    if (value) {
      if (activeIndex < 0) activeIndex = 0;
    } else {
      activeIndex = -1;
    }
  }

  function select(datum: Datum): void {
    if (interactive) onSelect?.(datum);
  }
</script>

{#if description !== ''}<p data-chart-description="">{description}</p>{/if}
<ChartLegend
  label={legendLabel}
  {labels}
  entries={interaction.legend}
  enabled={interaction.legendEnabled}
/>
<ChartPlot
  {context}
  {title}
  label={title || tableLabel}
  {labels}
  {formatValue}
  {interactive}
  tooltip={interaction.tooltip}
  interactionPoints={interaction.points}
  {activeIndex}
  onHover={hover}
  onSelect={select}
  onFocusChange={focusChange}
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
