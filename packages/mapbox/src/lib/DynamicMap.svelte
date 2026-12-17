<!-- @component
The interactive Mapbox GL map, panned and zoomed, with a fallback when WebGL is unavailable.
-->
<!--
  DynamicMap — the interactive, WebGL half: Mapbox GL, panned and zoomed.

  **Mapbox GL is this package's required peer, loaded through a dynamic
  `import()` inside the mount effect.** Three reasons, all of them
  load-bearing:

  - It is ~800 kB of WebGL. A static import would put a mapping engine in the
    shared chunk of every consumer of this package, whose maps live on two
    routes if they exist at all.
  - Its stylesheet is a side effect, and this package claims `sideEffects:
    false`. A top-level `import 'mapbox-gl/dist/mapbox-gl.css'` would make that
    claim false; importing it here means it arrives only where a map does.
  - A failed load must degrade, not throw: no WebGL, a blocked or 404'd
    bundle, and a constructor that throws all land on the same `catch` below,
    which shows `unavailableLabel`.

  ## ARIA contract

  The live map is `role="application"` named by `label`, because its input
  vocabulary is drag and pinch rather than anything a screen reader can narrate.
  When it cannot load, the region is replaced by a `<p>` carrying
  `unavailableLabel` — a sentence, not an empty rectangle. Both strings are
  props with English defaults; nothing here reads copy from a context.

  The map uses Mapbox's `cooperativeGestures`: the wheel zooms only with
  Ctrl/⌘ held, and one finger scrolls the page while two move the map, so the
  map never traps the page scroll. Mapbox shows its own hint when a gesture is
  blocked; its wording comes from `zoomHintLabel`, `zoomHintMacLabel` and
  `panHintLabel` through the `locale` option.
-->
<script module lang="ts">
  /** The teardown before the map exists: nothing to undo. */
  const noop = (): void => {};
</script>

<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { MapCamera, MapStyle } from './types.ts';

  // `style` is omitted from the spread because this component's `style` prop is
  // the MAP style, not the element's inline CSS.
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'> {
    /** A public-scope Mapbox token — safe in the client by design. Read once, at mount. */
    accessToken: string;
    /** The Mapbox style: its account (`mapbox` for the stock styles) and id. Read once, at mount: remount the map (`{#key}`) to change it. */
    style: MapStyle;
    /** The initial centre, zoom, bearing and pitch, read once at mount. */
    camera: MapCamera;
    /**
     * Rendered height; the width fills the container.
     * @defaultValue `400`
     */
    height?: number | undefined;
    /**
     * Names the map for assistive tech.
     * @defaultValue `'Map'`
     */
    label?: string | undefined;
    /**
     * Shown when one finger tries to move the map: two fingers move it.
     * @defaultValue `'Use two fingers to move the map'`
     */
    panHintLabel?: string | undefined;
    /**
     * Shown when the wheel scrolls over the map without Ctrl held.
     * @defaultValue `'Use ctrl + scroll to zoom the map'`
     */
    zoomHintLabel?: string | undefined;
    /**
     * `zoomHintLabel` on macOS, where the key is ⌘.
     * @defaultValue `'Use ⌘ + scroll to zoom the map'`
     */
    zoomHintMacLabel?: string | undefined;
    /**
     * Shown instead of the map when Mapbox GL or WebGL is unavailable.
     * @defaultValue `'Map unavailable'`
     */
    unavailableLabel?: string | undefined;
    /**
     * Called once, when the map has first painted or when it has failed and
     * shows `unavailableLabel` instead, so a placeholder over it can go.
     */
    onSettle?: (() => void) | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let {
    accessToken,
    style,
    camera,
    height = 400,
    label = 'Map',
    panHintLabel = 'Use two fingers to move the map',
    zoomHintLabel = 'Use ctrl + scroll to zoom the map',
    zoomHintMacLabel = 'Use ⌘ + scroll to zoom the map',
    unavailableLabel = 'Map unavailable',
    onSettle,
    class: className,
    ...rest
  }: Props = $props();

  /** Set when the optional peer is absent, so the reader is told rather than shown a blank box. */
  let failed = $state(false);

  /** Load Mapbox GL and draw the map into the node. */
  const mountMap: Attachment<HTMLDivElement> = (target) => {
    // The teardown has to survive the await: the returned function runs
    // whether or not the import has resolved, so it closes over a mutable slot
    // rather than the map itself.
    let dispose = noop;
    let cancelled = false;

    void (async () => {
      try {
        // `mapbox-gl/dist/mapbox-gl.css` is imported for its side effect — the
        // controls are unstyled without it, and this is the one place in the
        // package where a side-effecting import is correct. Both load at once:
        // the engine is the long fetch, and must not wait for the stylesheet.
        const [, mapbox] = await Promise.all([
          import('mapbox-gl/dist/mapbox-gl.css'),
          import('mapbox-gl'),
        ]);
        if (cancelled) return;

        const map = new mapbox.Map({
          container: target,
          accessToken,
          style: `mapbox://styles/${encodeURIComponent(style.username)}/${encodeURIComponent(style.styleId)}`,
          center: [camera.centre.longitude, camera.centre.latitude],
          zoom: camera.zoom,
          bearing: camera.bearing ?? 0,
          pitch: camera.pitch ?? 0,
          cooperativeGestures: true,
          locale: {
            'ScrollZoomBlocker.CtrlMessage': zoomHintLabel,
            'ScrollZoomBlocker.CmdMessage': zoomHintMacLabel,
            'TouchPanBlocker.Message': panHintLabel,
          },
        });
        map.addControl(new mapbox.NavigationControl({ showCompass: true, showZoom: true }));
        map.once('load', () => onSettle?.());
        dispose = () => map.remove();
      } catch {
        // The optional peer is not installed, or WebGL is unavailable. Either
        // way the reader gets a sentence, not an empty rectangle.
        failed = true;
        onSettle?.();
      }
    })();

    return () => {
      cancelled = true;
      dispose();
    };
  };
</script>

{#if failed}
  <p class="text-base-content/70 text-sm">{unavailableLabel}</p>
{:else}
  <div
    {...rest}
    {@attach mountMap}
    itemscope
    itemtype="https://schema.org/Map"
    role="application"
    aria-label={label}
    class={['relative touch-pan-y', className]}
    style:height="{height}px"
  ></div>
{/if}
