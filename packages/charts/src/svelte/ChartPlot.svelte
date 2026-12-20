<!--
  @component A resolved chart's `<svg role="img">`: its title, axes and every layer's marks. `Chart` places its text alternatives beside it.
-->
<script lang="ts">
  import type { ChartContext, DataRows } from '@thomasfosterau/charts/core';
  import { mount, unmount } from 'svelte';
  import { fromAction } from 'svelte/attachments';
  import type { SVGAttributes } from 'svelte/elements';
  import ChartAxes from './ChartAxes.svelte';
  import ChartInteraction from './ChartInteraction.svelte';
  import ChartMarks from './ChartMarks.svelte';
  import ChartTooltip from './ChartTooltip.svelte';
  import { isArrowKey, nextPointIndex, type ChartPoint } from './interaction.ts';

  type Datum = DataRows[number];

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, 'viewBox'> {
    /** The computed chart. */
    context: ChartContext;
    /** Drawn above the plot. */
    title: string | undefined;
    /** The SVG's accessible name. */
    label: string;
    labels: ReadonlyMap<string, string>;
    formatValue: (value: number) => string;
    interactive: boolean;
    tooltip: boolean;
    interactionPoints: ReadonlyArray<ChartPoint>;
    activeIndex: number;
    onHover: (index: number) => void;
    onSelect: (datum: Datum) => void;
    onFocusChange: (focused: boolean) => void;
  }

  interface InteractionParams {
    readonly interactive: boolean;
    readonly points: ReadonlyArray<ChartPoint>;
    readonly activeIndex: number;
    readonly onHover: (index: number) => void;
    readonly onSelect: (datum: Datum) => void;
  }

  interface TooltipParams {
    readonly enabled: boolean;
    readonly point: ChartPoint | undefined;
  }

  let {
    context,
    title,
    label,
    labels,
    formatValue,
    interactive,
    tooltip,
    interactionPoints,
    activeIndex,
    onHover,
    onSelect,
    onFocusChange,
    onkeydown,
    onfocus,
    onblur,
    ...rest
  }: Props = $props();

  const TITLE_COLOR = '#111827';
  const FONT_FAMILY = 'system-ui, sans-serif';

  const dimensions = $derived(context.dimensions);
  const hasAxes = $derived(
    context.layers.some((layer) => layer.mark !== 'tree' && layer.mark !== 'sector'),
  );
  const activePoint = $derived(interactionPoints[activeIndex]);

  function handleKey(key: string): boolean {
    if (isArrowKey(key)) {
      onHover(nextPointIndex(interactionPoints, activeIndex, key));
      return true;
    }
    if (key !== 'Enter' && key !== ' ') return false;
    const point = interactionPoints[activeIndex];
    if (point === undefined) return false;
    onSelect(point.datum);
    return true;
  }

  function interactionLayer(element: SVGGElement, initial: InteractionParams) {
    const props = $state({
      points: initial.points,
      activeIndex: initial.activeIndex,
      onHover: initial.onHover,
      onSelect: initial.onSelect,
    });
    let cleanup: (() => void) | undefined;
    const mountLayer = (): void => {
      const instance = mount(ChartInteraction, { target: element, props });
      cleanup = () => void unmount(instance);
    };
    if (initial.interactive) mountLayer();
    return {
      update(next: InteractionParams): void {
        props.points = next.points;
        props.activeIndex = next.activeIndex;
        props.onHover = next.onHover;
        props.onSelect = next.onSelect;
        if (next.interactive) {
          if (cleanup === undefined) mountLayer();
        } else {
          cleanup?.();
          cleanup = undefined;
        }
      },
      destroy(): void {
        cleanup?.();
      },
    };
  }

  function tooltipLayer(element: SVGSVGElement, initial: TooltipParams) {
    const target = element.parentElement;
    const props = $state({ point: initial.point });
    let cleanup: (() => void) | undefined;
    const mountTooltip = (): void => {
      if (target === null || props.point === undefined) return;
      const anchor = element.nextSibling;
      const instance = anchor
        ? mount(ChartTooltip, { target, anchor, props })
        : mount(ChartTooltip, { target, props });
      cleanup = () => void unmount(instance);
    };
    const sync = (next: TooltipParams): void => {
      props.point = next.point;
      if (next.enabled && next.point !== undefined) {
        if (cleanup === undefined) mountTooltip();
      } else {
        cleanup?.();
        cleanup = undefined;
      }
    };
    sync(initial);
    return {
      update: sync,
      destroy(): void {
        cleanup?.();
      },
    };
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<svg
  xmlns="http://www.w3.org/2000/svg"
  role={interactive ? 'group' : 'img'}
  aria-label={label}
  overflow="visible"
  tabindex={interactive ? 0 : undefined}
  aria-roledescription={interactive ? 'chart' : undefined}
  {...rest}
  onkeydown={(event) => {
    onkeydown?.(event);
    if (interactive && !event.defaultPrevented && handleKey(event.key)) event.preventDefault();
  }}
  onfocus={(event) => {
    onfocus?.(event);
    if (interactive && !event.defaultPrevented) onFocusChange(true);
  }}
  onblur={(event) => {
    onblur?.(event);
    if (interactive && !event.defaultPrevented) onFocusChange(false);
  }}
  viewBox="0 0 {dimensions.outer.width} {dimensions.outer.height}"
  {@attach fromAction(tooltipLayer, () => ({
    enabled: interactive && tooltip,
    point: activePoint,
  }))}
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
  <g
    transform="translate({dimensions.margins.left},{dimensions.margins.top})"
    {@attach fromAction(interactionLayer, () => ({
      interactive,
      points: interactionPoints,
      activeIndex,
      onHover,
      onSelect,
    }))}
  >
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
