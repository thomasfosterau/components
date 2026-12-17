<!--
  @component Renders a portable chart spec as an SVG named by its title, with its data as a visually hidden table; a newer spec's unknown mark as that table, visible; or a fallback when the spec or its data is unusable.

  Pure rendering: the geometry comes from
  `resolveChart` in a `$derived`, so the component renders the same under
  `svelte/server` and on the client. The SVG uses a viewBox, so it scales to
  its container with CSS. Colours are the core palette's and the shared
  interpreter greys, not daisyUI tokens: the chart must look the same as the
  spec's other renderers, which have no theme.

  Output: `<svg role="img" viewBox="0 0 {width} {height}">`, named by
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
  import type { ChartDocument } from '@thomasfosterau/charts';
  import type { DataRows, DataTable, Margins } from '@thomasfosterau/charts/core';
  import {
    outlineText,
    resolveChart,
    tableCaption,
    VISUALLY_HIDDEN_STYLE,
  } from '@thomasfosterau/charts/core';
  import type { TreeOutlineNode } from '@thomasfosterau/charts/core';
  import type { Snippet } from 'svelte';
  import type { SVGAttributes } from 'svelte/elements';
  import ChartPlot from './ChartPlot.svelte';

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
    /** Rendered instead of the chart when the spec is invalid, its data is missing or the geometry fails; receives the message. */
    fallback?: Snippet<[message: string]> | undefined;
    /**
     * The data table's caption, and the SVG's accessible name, when the spec has no `config.title`.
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
  }

  let {
    spec,
    data,
    width = 640,
    height = 360,
    margins,
    fallback,
    tableLabel = 'Chart data',
    rangeSeparator = ' to ',
    layerLabel = 'Layer',
    totalHeader = 'Total',
    percentHeader = 'Percent',
    unsupportedMessage = 'This chart type is not supported here, so its data is shown as a table.',
    class: className,
    ...rest
  }: Props = $props();

  const state = $derived(
    resolveChart(spec, { width, height }, data, {
      margins,
      rangeSeparator,
      totalHeader,
      percentHeader,
    }),
  );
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
    {@render dataTable(state.table, undefined)}
  </div>
{:else}
  {@const { geometry } = state.context}
  {@const title = state.spec.config?.title}
  <ChartPlot
    context={state.context}
    {title}
    label={title || tableLabel}
    {...rest}
    class={className}
  />
  {#if geometry.mark === 'tree'}
    <!-- A tree's children are presentational inside role="img", so its text
         alternative (the nested outline) is a sibling of the SVG. -->
    <div style={VISUALLY_HIDDEN_STYLE} data-chart-outline="">{@render outlineList(geometry.outline)}</div>
  {/if}
  <!-- The data as a table, for the same reason a sibling of the SVG. -->
  {#each state.tables as table, index (index)}{@render dataTable(table, VISUALLY_HIDDEN_STYLE)}{/each}
{/if}

{#snippet dataTable(table: DataTable, style: string | undefined)}
  <table {style} data-chart-table="">
    <caption>{tableCaption(table, layerLabel) ?? tableLabel}</caption>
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
            <td>{cell}</td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
{/snippet}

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
