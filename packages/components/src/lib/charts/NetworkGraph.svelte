<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { safeHref } from '../links/safe-href.ts';
  import {
    advanceNetworkLayout,
    buildNetworkNeighbours,
    createNetworkLayout,
    moveNetworkNode,
    selectNetwork,
    settleNetworkLayout,
    type NetworkLayout,
  } from './network.ts';
  import type { NetworkEdge, NetworkNode } from './types.ts';

  interface Props {
    nodes: readonly NetworkNode[];
    edges: readonly NetworkEdge[];
    title: string;
    description?: string | undefined;
    kindColours?: Readonly<Record<string, string>> | undefined;
    width?: number | undefined;
    height?: number | undefined;
    focusId?: string | undefined;
    hops?: number | undefined;
    showLabels?: boolean | undefined;
    showList?: boolean | undefined;
    animate?: boolean | undefined;
    legendLabel?: string | undefined;
    listLabel?: string | undefined;
    instructions?: string | undefined;
    class?: string | undefined;
  }

  let {
    nodes,
    edges,
    title,
    description = '',
    kindColours = {},
    width = 640,
    height = 480,
    focusId,
    hops = 1,
    showLabels = true,
    showList = false,
    animate = true,
    legendLabel = 'Node kinds',
    listLabel = '',
    instructions = 'Drag the background to pan and a node to move it. Scroll or press plus or minus to zoom. Use the arrow keys to pan.',
    class: className,
  }: Props = $props();

  interface Point {
    readonly x: number;
    readonly y: number;
  }

  interface Viewport {
    readonly offsetX: number;
    readonly offsetY: number;
    readonly zoom: number;
  }

  type DragState = {
    readonly pointerId: number;
    readonly capture: Element;
    readonly start: Point;
    last: Point;
    moved: boolean;
  } & ({ readonly kind: 'pan' } | { readonly kind: 'node'; readonly nodeId: string });

  const uid = $props.id();
  const instructionsId = `network-instructions-${uid}`;
  const selected = $derived(selectNetwork(nodes, edges, focusId, hops));
  const neighbours = $derived(buildNetworkNeighbours(selected));
  const kinds = $derived([...new Set(selected.nodes.map((node) => node.kind))]);
  const listCaption = $derived(listLabel === '' ? title : listLabel);

  let layout = $state<NetworkLayout>(
    untrack(() =>
      createNetworkLayout(selected.nodes, selected.edges, width, height, focusId),
    ),
  );
  let viewport = $state<Viewport>({ offsetX: 0, offsetY: 0, zoom: 1 });
  let surface = $state<SVGSVGElement>();
  let frame: number | undefined;
  let alpha = 1;
  let remaining = 0;
  let drag: DragState | undefined;
  let suppressClick = '';

  const colour = (kind: string): string => kindColours[kind] ?? 'var(--color-neutral)';

  const start = (strength: number, ticks: number, nodeCount: number): void => {
    alpha = strength;
    remaining = ticks;
    if (frame === undefined && nodeCount > 1) frame = requestAnimationFrame(runFrame);
  };

  const runFrame = (): void => {
    frame = undefined;
    if (remaining <= 0) return;
    alpha *= 0.94;
    layout = advanceNetworkLayout(layout, width, height, alpha);
    remaining -= 1;
    if (remaining > 0) frame = requestAnimationFrame(runFrame);
  };

  $effect(() => {
    const initial = createNetworkLayout(selected.nodes, selected.edges, width, height, focusId);
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
    viewport = { offsetX: 0, offsetY: 0, zoom: 1 };
    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      layout = settleNetworkLayout(initial, width, height);
      return;
    }
    layout = initial;
    start(1, 120, initial.nodes.length);
  });

  onMount(() => () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
  });

  const screenPoint = (event: PointerEvent | WheelEvent): Point => {
    if (surface === undefined) return { x: 0, y: 0 };
    const box = surface.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return { x: 0, y: 0 };
    return {
      x: ((event.clientX - box.left) / box.width) * width,
      y: ((event.clientY - box.top) / box.height) * height,
    };
  };

  const graphPoint = (point: Point): Point => ({
    x: (point.x - viewport.offsetX) / viewport.zoom,
    y: (point.y - viewport.offsetY) / viewport.zoom,
  });

  const zoomAt = (point: Point, factor: number): void => {
    const anchor = graphPoint(point);
    const zoom = Math.max(0.25, Math.min(4, viewport.zoom * factor));
    viewport = {
      zoom,
      offsetX: point.x - anchor.x * zoom,
      offsetY: point.y - anchor.y * zoom,
    };
  };

  const panStart = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    const capture = event.currentTarget;
    if (!(capture instanceof Element)) return;
    const point = screenPoint(event);
    drag = {
      kind: 'pan',
      pointerId: event.pointerId,
      capture,
      start: point,
      last: point,
      moved: false,
    };
    capture.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const nodeStart = (event: PointerEvent, nodeId: string): void => {
    if (event.button !== 0) return;
    const capture = event.currentTarget;
    if (!(capture instanceof Element)) return;
    event.stopPropagation();
    suppressClick = '';
    const point = screenPoint(event);
    drag = {
      kind: 'node',
      nodeId,
      pointerId: event.pointerId,
      capture,
      start: point,
      last: point,
      moved: false,
    };
    capture.setPointerCapture(event.pointerId);
    const node = layout.nodes.find((entry) => entry.id === nodeId);
    if (node !== undefined) {
      layout = moveNetworkNode(layout, nodeId, node.x, node.y, true);
    }
  };

  const pointerMove = (event: PointerEvent): void => {
    if (drag === undefined || drag.pointerId !== event.pointerId) return;
    const point = screenPoint(event);
    if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > 3) drag.moved = true;
    const dx = point.x - drag.last.x;
    const dy = point.y - drag.last.y;
    if (drag.kind === 'pan') {
      viewport = {
        ...viewport,
        offsetX: viewport.offsetX + dx,
        offsetY: viewport.offsetY + dy,
      };
    } else {
      const position = graphPoint(point);
      layout = moveNetworkNode(layout, drag.nodeId, position.x, position.y, true);
    }
    drag.last = point;
  };

  const pointerEnd = (event: PointerEvent, cancelled = false): void => {
    if (drag === undefined || drag.pointerId !== event.pointerId) return;
    const current = drag;
    drag = undefined;
    if (current.capture.hasPointerCapture(event.pointerId)) {
      current.capture.releasePointerCapture(event.pointerId);
    }
    if (current.kind === 'node') {
      const node = layout.nodes.find((entry) => entry.id === current.nodeId);
      if (node !== undefined) {
        layout = moveNetworkNode(layout, node.id, node.x, node.y, node.id === focusId);
      }
      if (current.moved || cancelled) suppressClick = current.nodeId;
      if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        start(0.4, 60, layout.nodes.length);
      }
    }
  };

  const clickNode = (event: MouseEvent, nodeId: string): void => {
    if (suppressClick !== nodeId) return;
    event.preventDefault();
    suppressClick = '';
  };

  const wheel = (event: WheelEvent): void => {
    event.preventDefault();
    zoomAt(screenPoint(event), event.deltaY > 0 ? 0.9 : 1.1);
  };

  const panDirections = new Map<string, Point>([
    ['ArrowLeft', { x: 40, y: 0 }],
    ['ArrowRight', { x: -40, y: 0 }],
    ['ArrowUp', { x: 0, y: 40 }],
    ['ArrowDown', { x: 0, y: -40 }],
  ]);

  const keydown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const factor = event.key === '+' || event.key === '=' ? 1.1 : event.key === '-' ? 0.9 : 0;
    if (factor !== 0) {
      zoomAt({ x: width / 2, y: height / 2 }, factor);
      event.preventDefault();
      return;
    }
    const direction = panDirections.get(event.key);
    if (direction === undefined) return;
    const step = event.shiftKey ? 4 : 1;
    viewport = {
      ...viewport,
      offsetX: viewport.offsetX + direction.x * step,
      offsetY: viewport.offsetY + direction.y * step,
    };
    event.preventDefault();
  };
</script>

<figure class={['not-prose space-y-2', className]}>
  <figcaption class="space-y-1">
    <p class="text-base font-semibold">{title}</p>
    {#if description !== ''}
      <p class="text-base-content/70 text-sm">{description}</p>
    {/if}
  </figcaption>

  <p id={instructionsId} class="sr-only">{instructions}</p>

  {#if kinds.length > 1}
    <ul aria-label={legendLabel} class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {#each kinds as kind (kind)}
        <li class="flex items-center gap-1.5">
          <span
            class="inline-block size-2.5 rounded-full forced-color-adjust-none forced-colors:outline forced-colors:outline-[CanvasText]"
            style:background-color={colour(kind)}
            aria-hidden="true"
          ></span>
          {kind}
        </li>
      {/each}
    </ul>
  {/if}

  <div class="border-base-300 bg-base-100 rounded-box overflow-hidden border">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <svg
      bind:this={surface}
      {width}
      {height}
      viewBox={`0 0 ${width} ${height}`}
      class="focus-visible:outline-primary block h-auto w-full touch-none select-none focus:outline-hidden focus-visible:outline-2 focus-visible:-outline-offset-2"
      role="application"
      aria-label={title}
      aria-describedby={instructionsId}
      tabindex="0"
      onpointerdown={panStart}
      onpointermove={pointerMove}
      onpointerup={(event) => pointerEnd(event)}
      onpointercancel={(event) => pointerEnd(event, true)}
      onwheel={wheel}
      onkeydown={keydown}
    >
      <g
        transform={`translate(${viewport.offsetX} ${viewport.offsetY}) scale(${viewport.zoom})`}
      >
        <g
          class="forced-color-adjust-none"
          fill="none"
          stroke-width="1.25"
          opacity="0.5"
          aria-hidden="true"
        >
          {#each layout.edges as edge, index (index)}
            {@const source = layout.nodes[edge.source]}
            {@const target = layout.nodes[edge.target]}
            {#if source !== undefined && target !== undefined}
              {#if edge.source === edge.target}
                <path
                  d={`M ${source.x} ${source.y - 10} C ${source.x + 32} ${source.y - 32}, ${source.x + 32} ${source.y + 32}, ${source.x} ${source.y + 10}`}
                  stroke={colour(edge.kind)}
                />
              {:else}
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={colour(edge.kind)}
                />
              {/if}
            {/if}
          {/each}
        </g>

        <g class="forced-color-adjust-none">
          {#each layout.nodes as node (node.id)}
            <a
              href={safeHref(node.href)}
              aria-label={node.label}
              class="focus-visible:outline-primary cursor-pointer focus:outline-hidden focus-visible:outline-2"
              onpointerdown={(event) => nodeStart(event, node.id)}
              onclick={(event) => clickNode(event, node.id)}
            >
              <title>{node.label}</title>
              <g transform={`translate(${node.x} ${node.y})`}>
                <circle
                  r="10"
                  fill={colour(node.kind)}
                  class="stroke-base-100 forced-colors:stroke-[CanvasText]"
                  stroke-width="2"
                />
                {#if showLabels}
                  <text
                    x="14"
                    y="4"
                    class="fill-base-content forced-colors:fill-[CanvasText] text-[10px]"
                    aria-hidden="true"
                  >
                    {node.label}
                  </text>
                {/if}
              </g>
            </a>
          {/each}
        </g>
      </g>
    </svg>
  </div>

  <div class={showList ? 'overflow-x-auto' : 'sr-only'}>
    {#if showList}
      <p class="font-semibold">{listCaption}</p>
    {/if}
    <ul aria-label={listCaption} class="space-y-2">
      {#each selected.nodes as node (node.id)}
        {@const links = neighbours.get(node.id) ?? []}
        <li>
          <a class="link font-medium" href={safeHref(node.href)} tabindex={showList ? undefined : -1}>
            {node.label}
          </a>
          <span class="text-base-content/70 text-sm"> ({node.kind})</span>
          {#if links.length > 0}
            <ul class="ml-5 list-disc">
              {#each links as link, index (index)}
                <li>
                  <span class="text-base-content/70 text-sm">{link.edge.kind}:</span>
                  <a
                    class="link"
                    href={safeHref(link.node.href)}
                    tabindex={showList ? undefined : -1}
                  >
                    {link.node.label}
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ul>
  </div>
</figure>
