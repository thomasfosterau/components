<!--
  @component Renders a portable chart spec as an SVG named by its title, with its data as a visually hidden table; a newer spec's unknown mark as that table, visible; or a fallback when the spec or its data is unusable.

  Geometry comes from `resolveChart` in a `$derived`. Static output renders
  identically under `svelte/server` and on the client; interactive targets and
  tooltips mount only in the browser. The SVG uses a viewBox, so it scales to
  its container with CSS. Categorical colours use the theme's four chart
  slots in domain order, then its neutral slot without cycling; axes and text
  use the shared interpreter greys.

  Output: by default, `<svg role="img" viewBox="0 0 {width} {height}">`, named by
  `aria-label` from `config.title` (also drawn above the plot), else
  `tableLabel`, as the `/richtext` interpreter names it, followed by
  the chart's data as a visually hidden `<table data-chart-table>` captioned
  by the title, else `tableLabel`. The SVG's `role="img"` makes its own
  children presentational, so the table is its sibling. For a newer `1.N`
  spec whose mark it cannot draw it renders `<div data-chart-unsupported>`
  with `unsupportedMessage` and the same table, visible (`class` lands on the
  `<div>`). On an error it renders `fallback`, or by default
  `<div role="alert" data-chart-error>` with the message. Rest attributes are
  spread onto the `<svg>`; `class` also lands on the default fallback `<div>`,
  and an `aria-label` replaces the one taken from `config.title`. Shipped as
  `.svelte` source, so the consumer's Svelte compiles it.
-->
<script lang="ts">
  import {
    seriesChartExtension,
    seriesLabelMap,
    type ChartDocument,
  } from '@thomasfosterau/charts';
  import type { DataRows, Margins } from '@thomasfosterau/charts/core';
  import { resolveChart } from '@thomasfosterau/charts/core';
  import type { Snippet } from 'svelte';
  import type { SVGAttributes } from 'svelte/elements';
  import ChartReady from './ChartReady.svelte';
  import ChartTable from './ChartTable.svelte';
  import { NEUTRAL_CHART_COLOR, THEME_CHART_COLORS } from './palette.ts';

  type Datum = DataRows[number];

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, 'viewBox'> {
    /** The portable chart spec. Validated again at render time, since specs come from documents. */
    spec: ChartDocument;
    /** Resolved data rows. Required when the spec's data is a reference; replaces inline values when given. */
    data?: DataRows | undefined;
    /**
     * Outer width in pixels; sets the `viewBox`, and with it the aspect ratio.
     * @defaultValue 640
     */
    width?: number | undefined;
    /**
     * Outer height in pixels.
     * @defaultValue 360
     */
    height?: number | undefined;
    /** Margin overrides, merged over the core's `DEFAULT_MARGINS`. */
    margins?: Partial<Margins> | undefined;
    description?: string | undefined;
    showTable?: boolean | undefined;
    legendLabel?: string | undefined;
    formatValue?: ((value: number) => string) | undefined;
    /** Rendered instead of the chart when the spec is invalid, its data is missing or the geometry fails; receives the message. */
    fallback?: Snippet<[message: string]> | undefined;
    /**
     * The data table's caption. Also the SVG's accessible name when the spec has no `config.title`.
     * @defaultValue 'Chart data'
     */
    tableLabel?: string | undefined;
    /**
     * Joins a range's start and end in the data table.
     * @defaultValue ' to '
     */
    rangeSeparator?: string | undefined;
    /**
     * Names a layer in a layered chart's table captions (spec 1.2): `Layer 2 of 3`.
     * @defaultValue 'Layer'
     */
    layerLabel?: string | undefined;
    /**
     * The header of a stacked bar chart's total column (spec 1.2).
     * @defaultValue 'Total'
     */
    totalHeader?: string | undefined;
    /**
     * The header of a sector chart's percentage column (spec 1.2).
     * @defaultValue 'Percent'
     */
    percentHeader?: string | undefined;
    /**
     * Shown above the data table when a newer spec's mark is one this version cannot draw.
     * @defaultValue 'This chart type is not supported here, so its data is shown as a table.'
     */
    unsupportedMessage?: string | undefined;
    interactive?: boolean | undefined;
    onSelect?: ((datum: Datum) => void) | undefined;
  }

  let {
    spec,
    data,
    width = 640,
    height = 360,
    margins,
    description: descriptionProp,
    showTable = false,
    legendLabel: legendLabelProp,
    formatValue = (value: number) => String(value),
    fallback,
    tableLabel: tableLabelProp,
    rangeSeparator = ' to ',
    layerLabel = 'Layer',
    totalHeader = 'Total',
    percentHeader = 'Percent',
    unsupportedMessage = 'This chart type is not supported here, so its data is shown as a table.',
    interactive = false,
    onSelect,
    class: className,
    ...rest
  }: Props = $props();

  const state = $derived(
    resolveChart(spec, { width, height }, data, {
      margins,
      rangeSeparator,
      totalHeader,
      percentHeader,
      formatValue,
      colorPalette: THEME_CHART_COLORS,
      overflowColor: NEUTRAL_CHART_COLOR,
      defaultZero: true,
    }),
  );
  const migration = $derived(seriesChartExtension(spec));
  const labels = $derived(seriesLabelMap(migration));
  const description = $derived(descriptionProp ?? migration?.description ?? '');
  const captionOverride = $derived(tableLabelProp ?? migration?.tableLabel);
  const tableLabel = $derived(captionOverride ?? 'Chart data');
  const legendLabel = $derived(legendLabelProp ?? migration?.legendLabel ?? 'Series');
</script>

{#if state.kind === 'error'}
  {#if fallback}
    {@render fallback(state.message)}
  {:else}
    <div class={className} role="alert" data-chart-error="">{state.message}</div>
  {/if}
{:else if state.kind === 'unsupported'}
  <div class={className} data-chart-unsupported="">
    <p>{unsupportedMessage}</p>
    <ChartTable
      table={state.table}
      style={undefined}
      label={tableLabel}
      {layerLabel}
      {captionOverride}
    />
  </div>
{:else}
  <ChartReady
    spec={state.spec}
    context={state.context}
    tables={state.tables}
    {data}
    {description}
    {legendLabel}
    {labels}
    {formatValue}
    {showTable}
    {tableLabel}
    {layerLabel}
    {captionOverride}
    {interactive}
    {onSelect}
    {...rest}
    class={className}
  />
{/if}
