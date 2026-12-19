<script lang="ts">
  import type { DataRows } from '@thomasfosterau/charts/core';
  import type { ChartPoint } from './interaction.ts';

  type Datum = DataRows[number];

  interface Props {
    points: ReadonlyArray<ChartPoint>;
    activeIndex: number;
    onHover: (index: number) => void;
    onSelect: (datum: Datum) => void;
  }

  let { points, activeIndex, onHover, onSelect }: Props = $props();

  const active = $derived(points[activeIndex]);

  function selectOnKey(event: KeyboardEvent, datum: Datum): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onSelect(datum);
  }
</script>

<g data-chart-interaction="" aria-hidden="true">
  {#each points as point, index (point.id)}
    {#if point.shape.kind === 'circle'}
      <circle
        cx={point.shape.x}
        cy={point.shape.y}
        r={point.shape.radius}
        fill="transparent"
        pointer-events="all"
        role="button"
        tabindex="-1"
        data-chart-point={point.id}
        data-point-index={index}
        onpointerenter={() => onHover(index)}
        onpointerleave={() => onHover(-1)}
        onkeydown={(event) => selectOnKey(event, point.datum)}
        onclick={() => onSelect(point.datum)}
      />
    {:else if point.shape.kind === 'rect'}
      <rect
        x={point.shape.x}
        y={point.shape.y}
        width={point.shape.width}
        height={point.shape.height}
        fill="transparent"
        pointer-events="all"
        role="button"
        tabindex="-1"
        data-chart-point={point.id}
        data-point-index={index}
        onpointerenter={() => onHover(index)}
        onpointerleave={() => onHover(-1)}
        onkeydown={(event) => selectOnKey(event, point.datum)}
        onclick={() => onSelect(point.datum)}
      />
    {:else if point.shape.kind === 'line'}
      <line
        x1={point.shape.x1}
        y1={point.shape.y1}
        x2={point.shape.x2}
        y2={point.shape.y2}
        stroke="transparent"
        stroke-width="10"
        pointer-events="all"
        role="button"
        tabindex="-1"
        data-chart-point={point.id}
        data-point-index={index}
        onpointerenter={() => onHover(index)}
        onpointerleave={() => onHover(-1)}
        onkeydown={(event) => selectOnKey(event, point.datum)}
        onclick={() => onSelect(point.datum)}
      />
    {:else}
      <path
        d={point.shape.d}
        transform={point.shape.transform}
        fill="transparent"
        pointer-events="all"
        role="button"
        tabindex="-1"
        data-chart-point={point.id}
        data-point-index={index}
        onpointerenter={() => onHover(index)}
        onpointerleave={() => onHover(-1)}
        onkeydown={(event) => selectOnKey(event, point.datum)}
        onclick={() => onSelect(point.datum)}
      />
    {/if}
  {/each}
  {#if active}
    <circle
      cx={active.x}
      cy={active.y}
      r="7"
      fill="none"
      stroke="Highlight"
      stroke-width="2"
      pointer-events="none"
      data-chart-focus-marker=""
    />
  {/if}
</g>
