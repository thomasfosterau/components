<!-- @component
An interactive map rendered by a supplied MapEngine, with keyboard pan/zoom and a text fallback.
-->
<script module lang="ts">
  const PAN_KEYS: Readonly<Record<string, readonly [number, number]>> = {
    ArrowLeft: [1, 0],
    ArrowRight: [-1, 0],
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
  };
</script>

<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes, KeyboardEventHandler } from 'svelte/elements';
  import type { MapEngine, MapLayer, MapSource } from './engine.ts';
  import type { MapCamera, MapStyle } from './types.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style' | 'onkeydown'> {
    engine: MapEngine;
    style: MapStyle;
    camera: MapCamera;
    sources?: readonly MapSource[] | undefined;
    layers?: readonly MapLayer[] | undefined;
    height?: number | undefined;
    label?: string | undefined;
    panHintLabel?: string | undefined;
    zoomHintLabel?: string | undefined;
    zoomHintMacLabel?: string | undefined;
    unavailableLabel?: string | undefined;
    onSettle?: (() => void) | undefined;
    onCameraChange?: ((camera: MapCamera) => void) | undefined;
    onError?: ((error: unknown) => void) | undefined;
    onkeydown?: KeyboardEventHandler<HTMLDivElement> | undefined;
    class?: string | undefined;
  }

  let {
    engine,
    style,
    camera,
    sources = [],
    layers = [],
    height = 400,
    label = 'Map',
    panHintLabel = 'Use two fingers to move the map',
    zoomHintLabel = 'Use ctrl + scroll to zoom the map',
    zoomHintMacLabel = 'Use ⌘ + scroll to zoom the map',
    unavailableLabel = 'Map unavailable',
    onSettle,
    onCameraChange,
    onError,
    onkeydown: callerKeydown,
    tabindex = 0,
    class: className,
    ...rest
  }: Props = $props();

  let failed = $state(false);
  let ready = $state(false);

  const mountMap: Attachment<HTMLDivElement> = (target) => {
    let cancelled = false;
    let created = false;
    let destroyed = false;
    let settled = false;
    const settle = (): void => {
      if (settled || cancelled) return;
      settled = true;
      onSettle?.();
    };
    const destroy = (): void => {
      if (!created || destroyed) return;
      destroyed = true;
      engine.destroy();
    };
    const offLoad = engine.on('load', settle);
    const offError = engine.on('error', (event) => {
      if (!cancelled) onError?.(event.error);
    });
    const offCamera = engine.on('camera', (event) => {
      if (!cancelled) onCameraChange?.(event.camera);
    });

    void (async () => {
      try {
        await engine.create(target, {
          style,
          camera,
          sources,
          layers,
          panHintLabel,
          zoomHintLabel,
          zoomHintMacLabel,
        });
        created = true;
        if (cancelled) {
          destroy();
          return;
        }
        ready = true;
      } catch (error) {
        if (cancelled) return;
        failed = true;
        onError?.(error);
        settle();
      }
    })();

    return () => {
      cancelled = true;
      ready = false;
      offLoad();
      offError();
      offCamera();
      destroy();
    };
  };

  const handleKeydown: KeyboardEventHandler<HTMLDivElement> = (event) => {
    callerKeydown?.(event);
    if (event.defaultPrevented || !ready) return;
    const direction = PAN_KEYS[event.key];
    if (direction !== undefined) {
      event.preventDefault();
      const step = event.shiftKey ? 160 : 40;
      engine.panBy(direction[0] * step, direction[1] * step);
      return;
    }
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      engine.zoomBy(1);
    } else if (event.key === '-') {
      event.preventDefault();
      engine.zoomBy(-1);
    }
  };
</script>

{#if failed}
  <p class="text-base-content/70 text-sm">{unavailableLabel}</p>
{:else}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    {...rest}
    {@attach mountMap}
    itemscope
    itemtype="https://schema.org/Map"
    role="application"
    aria-label={label}
    {tabindex}
    onkeydown={handleKeydown}
    class={['relative touch-pan-y', className]}
    style:height="{height}px"
  ></div>
{/if}
