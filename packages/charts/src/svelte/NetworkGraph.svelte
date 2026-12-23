<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import NetworkGraphHint from './NetworkGraphHint.svelte';
  import NetworkGraphList from './NetworkGraphList.svelte';
  import {
    advanceNetworkLayout,
    buildNetworkNeighbours,
    createNetworkLayout,
    moveNetworkNode,
    panNetworkViewport,
    pinchNetworkViewport,
    selectNetwork,
    settleNetworkLayout,
    zoomNetworkViewport,
    type NetworkEdge,
    type NetworkLayout,
    type NetworkNode,
    type NetworkPoint,
    type NetworkViewport,
  } from './network.ts';
  import { safeNetworkHref } from './safe-href.ts';

  interface Props {
    nodes: readonly NetworkNode[];
    edges: readonly NetworkEdge[];
    title: string;
    description?: string | undefined;
    /** A CSS colour per node or edge kind; a kind without one draws in `--color-base-content`. */
    kindColours?: Readonly<Record<string, string>> | undefined;
    width?: number | undefined;
    height?: number | undefined;
    focusId?: string | undefined;
    hops?: number | undefined;
    showLabels?: boolean | undefined;
    showList?: boolean | undefined;
    animate?: boolean | undefined;
    /**
     * Let the page scroll past the graph: the wheel zooms only with Ctrl or ⌘
     * held, and one finger scrolls the page while two pan and zoom. `false`
     * gives the graph every wheel turn and touch.
     *
     * @defaultValue true
     */
    cooperativeGestures?: boolean | undefined;
    legendLabel?: string | undefined;
    listLabel?: string | undefined;
    /** Read to screen readers; the default follows `cooperativeGestures`. */
    instructions?: string | undefined;
    /** Shown when the wheel turns over the graph without Ctrl. @defaultValue 'Use Ctrl + scroll to zoom' */
    zoomHintLabel?: string | undefined;
    /** `zoomHintLabel` on Apple devices. @defaultValue 'Use ⌘ + scroll to zoom' */
    zoomHintMacLabel?: string | undefined;
    /** Shown when one finger moves over the graph. @defaultValue 'Use two fingers to move the graph' */
    panHintLabel?: string | undefined;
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
    cooperativeGestures = true,
    legendLabel = 'Node kinds',
    listLabel = '',
    instructions = cooperativeGestures
      ? 'Drag the background to pan and a node to move it. Hold Ctrl or Command and scroll, or press plus or minus, to zoom. Use the arrow keys to pan. On a touch screen, use two fingers to pan and zoom.'
      : 'Drag the background to pan and a node to move it. Scroll or press plus or minus to zoom. Use the arrow keys to pan.',
    zoomHintLabel = 'Use Ctrl + scroll to zoom',
    zoomHintMacLabel = 'Use ⌘ + scroll to zoom',
    panHintLabel = 'Use two fingers to move the graph',
    class: className,
  }: Props = $props();

  type Point = NetworkPoint;
  type Viewport = NetworkViewport;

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
  /** The fingers down on the graph, in the order they landed. */
  let touches: readonly { readonly id: number; readonly point: Point }[] = [];
  let hint = $state('');
  let hintShown = $state(false);
  let hintTimer: ReturnType<typeof setTimeout> | undefined;

  const colour = (kind: string): string => kindColours[kind] ?? 'var(--color-base-content)';

  const animates = (): boolean =>
    animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    if (!animates()) {
      layout = settleNetworkLayout(initial, width, height);
      return;
    }
    layout = initial;
    start(1, 120, initial.nodes.length);
  });

  onMount(() => () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    clearTimeout(hintTimer);
  });

  const showHint = (label: string): void => {
    hint = label;
    hintShown = true;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      hintShown = false;
    }, 1500);
  };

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
    viewport = zoomNetworkViewport(viewport, point, factor);
  };

  /** Whether a press may start a drag: a second finger pinches instead, and a cooperative graph leaves one finger to the page. */
  const startsDrag = (event: PointerEvent): boolean => {
    if (event.pointerType !== 'touch') return event.button === 0;
    touches = [
      ...touches.filter((touch) => touch.id !== event.pointerId),
      { id: event.pointerId, point: screenPoint(event) },
    ];
    if (touches.length === 1) return !cooperativeGestures;
    endDrag(true);
    return false;
  };

  const panStart = (event: PointerEvent): void => {
    if (!startsDrag(event)) return;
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
    if (typeof capture.setPointerCapture === 'function') {
      capture.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
  };

  const nodeStart = (event: PointerEvent, nodeId: string): void => {
    event.stopPropagation();
    suppressClick = '';
    if (!startsDrag(event)) return;
    const capture = event.currentTarget;
    if (!(capture instanceof Element)) return;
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
    if (typeof capture.setPointerCapture === 'function') {
      capture.setPointerCapture(event.pointerId);
    }
    const node = layout.nodes.find((entry) => entry.id === nodeId);
    if (node !== undefined) {
      layout = moveNetworkNode(layout, nodeId, node.x, node.y, true);
    }
  };

  const pinch = (event: PointerEvent): void => {
    const before = touches;
    touches = before.map((touch) =>
      touch.id === event.pointerId ? { id: touch.id, point: screenPoint(event) } : touch,
    );
    viewport = pinchNetworkViewport(
      viewport,
      before.map((touch) => touch.point),
      touches.map((touch) => touch.point),
    );
  };

  const dragTo = (active: DragState, point: Point): void => {
    if (Math.hypot(point.x - active.start.x, point.y - active.start.y) > 3) active.moved = true;
    if (active.kind === 'pan') {
      viewport = panNetworkViewport(viewport, point.x - active.last.x, point.y - active.last.y);
    } else {
      const position = graphPoint(point);
      layout = moveNetworkNode(layout, active.nodeId, position.x, position.y, true);
    }
    active.last = point;
  };

  const pointerMove = (event: PointerEvent): void => {
    pinch(event);
    if (drag?.pointerId === event.pointerId) dragTo(drag, screenPoint(event));
  };

  const pointerEnd = (event: PointerEvent, cancelled = false): void => {
    touches = touches.filter((touch) => touch.id !== event.pointerId);
    if (drag?.pointerId === event.pointerId) endDrag(cancelled);
  };

  const endDrag = (cancelled: boolean): void => {
    const current = drag;
    if (current === undefined) return;
    drag = undefined;
    if (current.capture.hasPointerCapture(current.pointerId)) {
      current.capture.releasePointerCapture(current.pointerId);
    }
    if (current.kind === 'node') dropNode(current.nodeId, current.moved || cancelled);
  };

  /** Let go of a dragged node; `held` keeps the press from following its link. */
  const dropNode = (nodeId: string, held: boolean): void => {
    const node = layout.nodes.find((entry) => entry.id === nodeId);
    if (node !== undefined) {
      layout = moveNetworkNode(layout, node.id, node.x, node.y, node.id === focusId);
    }
    if (held) suppressClick = nodeId;
    if (animates()) start(0.4, 60, layout.nodes.length);
  };

  const clickNode = (event: MouseEvent, nodeId: string): void => {
    if (suppressClick !== nodeId) return;
    event.preventDefault();
    suppressClick = '';
  };

  /** Whether a wheel turn is left to the page: with cooperative gestures, unless Ctrl or ⌘ is held. */
  const scrollsPage = (event: WheelEvent): boolean =>
    cooperativeGestures && !event.ctrlKey && !event.metaKey;

  const zoomHint = (): string =>
    navigator.userAgent.includes('Mac') ? zoomHintMacLabel : zoomHintLabel;

  const wheel = (event: WheelEvent): void => {
    if (scrollsPage(event)) {
      showHint(zoomHint());
      return;
    }
    event.preventDefault();
    zoomAt(screenPoint(event), event.deltaY > 0 ? 0.9 : 1.1);
  };

  const touch = (event: TouchEvent): void => {
    if (event.touches.length > 1) {
      if (event.cancelable) event.preventDefault();
    } else if (event.type === 'touchmove') showHint(panHintLabel);
  };

  // `touch-action: pan-y` gives the page one finger, but two fingers would
  // scroll it as well; only cancelling their touch events keeps them here.
  // Svelte's `ontouchmove` is passive, so it can't cancel.
  const keepTwoFingers: Attachment<SVGSVGElement> = (node) => {
    if (!cooperativeGestures) return;
    node.addEventListener('touchstart', touch, { passive: false });
    node.addEventListener('touchmove', touch, { passive: false });
    return () => {
      node.removeEventListener('touchstart', touch);
      node.removeEventListener('touchmove', touch);
    };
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
    viewport = panNetworkViewport(viewport, direction.x * step, direction.y * step);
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

  <div class="border-base-300 bg-base-100 rounded-box relative overflow-hidden border">
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <svg
      bind:this={surface}
      {width}
      {height}
      viewBox={`0 0 ${width} ${height}`}
      {@attach keepTwoFingers}
      class={[
        'focus-visible:outline-primary block h-auto w-full select-none focus:outline-hidden focus-visible:outline-2 focus-visible:-outline-offset-2',
        cooperativeGestures ? 'touch-pan-y' : 'touch-none',
      ]}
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
              href={safeNetworkHref(node.href)}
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
    <NetworkGraphHint label={hint} shown={hintShown} />
  </div>

  <NetworkGraphList nodes={selected.nodes} {neighbours} caption={listCaption} shown={showList} />
</figure>
