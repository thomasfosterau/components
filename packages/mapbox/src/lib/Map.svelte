<!-- @component
A static raster map first, upgraded to the interactive map on hydration, when it scrolls into view, or when the reader asks for it (`upgrade`).
-->
<script lang="ts">
  import { UpgradingMap } from '@thomasfosterau/components/maps';
  import DynamicMap from './DynamicMap.svelte';
  import StaticMap from './StaticMap.svelte';
  import type { MapCamera, MapStyle } from './types.ts';

  interface Props {
    /** A public-scope Mapbox token — safe in the client by design. */
    accessToken: string;
    /** The Mapbox style: its account (`mapbox` for the stock styles) and id. */
    style: MapStyle;
    /** The centre, zoom, bearing and pitch. */
    camera: MapCamera;
    /** Intrinsic width of the raster; the live map fills its container's width. */
    width: number;
    /** Intrinsic height of the raster, and the height of the live map. */
    height: number;
    /** What this map tells the reader; `''` only where it is decoration. */
    alt: string;
    /**
     * Whether to upgrade to the pannable map at all.
     * @defaultValue `true`
     */
    interactive?: boolean | undefined;
    /**
     * When the raster becomes the live map: on hydration, once it nears the
     * viewport, or only when the reader presses the explore button over it.
     * @defaultValue `'hydrate'`
     */
    upgrade?: 'hydrate' | 'visible' | 'interaction' | undefined;
    /**
     * The explore button's text and accessible name, with `upgrade="interaction"`.
     * @defaultValue `'Explore the map'`
     */
    exploreLabel?: string | undefined;
    /**
     * Load the raster straight away with high priority, for a map above the
     * fold; otherwise it loads lazily.
     * @defaultValue `false`
     */
    eager?: boolean | undefined;
    /** Passed to `DynamicMap`; shown when one finger tries to move the map. */
    panHintLabel?: string | undefined;
    /** Passed to `DynamicMap`; shown when the wheel scrolls without Ctrl held. */
    zoomHintLabel?: string | undefined;
    /** Passed to `DynamicMap`; `zoomHintLabel` on macOS, where the key is ⌘. */
    zoomHintMacLabel?: string | undefined;
    /** Passed to `DynamicMap`; shown when Mapbox GL or WebGL is unavailable. */
    unavailableLabel?: string | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let {
    accessToken,
    style,
    camera,
    width,
    height,
    interactive,
    upgrade,
    exploreLabel,
    eager,
    panHintLabel,
    zoomHintLabel,
    zoomHintMacLabel,
    unavailableLabel,
    alt,
    class: className,
  }: Props = $props();
</script>

<UpgradingMap {alt} {interactive} {upgrade} {exploreLabel} {eager} class={className}>
  {#snippet placeholder(props)}
    <StaticMap
      {accessToken}
      {style}
      view={{ kind: 'camera', camera }}
      {width}
      {height}
      {...props}
    />
  {/snippet}
  {#snippet live(props)}
    <DynamicMap
      {accessToken}
      {style}
      {camera}
      {height}
      {panHintLabel}
      {zoomHintLabel}
      {zoomHintMacLabel}
      {unavailableLabel}
      {...props}
    />
  {/snippet}
</UpgradingMap>
