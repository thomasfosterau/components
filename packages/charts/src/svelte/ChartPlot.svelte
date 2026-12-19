<!--
  @component A resolved chart's `<svg role="img">`: its title, axes and every layer's marks. `Chart` places its text alternatives beside it.
-->
<script lang="ts">
  import type { ChartContext } from '@thomasfosterau/charts/core';
  import type { SVGAttributes } from 'svelte/elements';
  import ChartAxes from './ChartAxes.svelte';
  import ChartMarks from './ChartMarks.svelte';

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, 'viewBox'> {
    /** The computed chart. */
    context: ChartContext;
    /** Drawn above the plot. */
    title: string | undefined;
    /** The SVG's accessible name. */
    label: string;
    labels: ReadonlyMap<string, string>;
    formatValue: (value: number) => string;
  }

  let { context, title, label, labels, formatValue, ...rest }: Props = $props();

  const TITLE_COLOR = '#111827';
  const FONT_FAMILY = 'system-ui, sans-serif';

  const dimensions = $derived(context.dimensions);
  const hasAxes = $derived(
    context.layers.some((layer) => layer.mark !== 'tree' && layer.mark !== 'sector'),
  );
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  role="img"
  aria-label={label}
  overflow="visible"
  {...rest}
  viewBox="0 0 {dimensions.outer.width} {dimensions.outer.height}"
>
  {#if title}
    <text
      x={dimensions.outer.width / 2}
      y={dimensions.margins.top / 2}
      text-anchor="middle"
      dominant-baseline="middle"
      font-family={FONT_FAMILY}
      font-size="14"
      font-weight="600"
      fill={TITLE_COLOR}>{title}</text
    >
  {/if}
  <g transform="translate({dimensions.margins.left},{dimensions.margins.top})">
    {#if hasAxes}
      <ChartAxes
        ticks={context.ticks}
        plot={dimensions.plot}
        yScale={context.scales.y}
        {formatValue}
      />
    {/if}
    {#each context.layers as layer, index (index)}<ChartMarks geometry={layer} {labels} />{/each}
  </g>
</svg>
