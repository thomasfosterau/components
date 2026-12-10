<!-- @component
A static raster map first, upgraded to the interactive map on hydration, when it scrolls into view, or when the reader asks for it (`upgrade`).
-->
<!--
  Map — the static raster first, the interactive map once the page has
  hydrated.

  The obvious implementation branches on a framework's `browser` flag and puts
  the static map inside a `<noscript>`, which means: a reader with JavaScript
  sees NOTHING until the WebGL engine has downloaded, parsed and painted, and a
  reader without it gets an image the browser has to re-fetch. Both halves are
  wrong, and the framework import is how a shared component ends up knowing
  which app it is in.

  This renders the static raster on the server and in the first client frame —
  so the map is visible immediately, at the right size, with no layout shift —
  and swaps in `DynamicMap` from an effect, which by definition only runs in a
  browser. No app import, no `<noscript>`, and the slow path is the upgrade
  rather than the whole thing.

  `interactive={false}` pins it to the raster, for a thumbnail or a print view.

  `upgrade` says when the swap happens. `'hydrate'` (the default) swaps on
  mount. `'visible'` waits until the raster nears the viewport. `'interaction'`
  covers the raster with one button, named `exploreLabel`, and swaps only when
  the reader presses it, then moves focus to the live map: a reader who never
  touches the map never downloads the engine.

  ## ARIA contract

  One name, `alt`, serves both halves: it is the raster's alternative text and,
  once upgraded, the live map's accessible name. A map that renamed itself on
  hydration would be a different thing to a screen reader than to everyone else.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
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
    /** Passed to `DynamicMap`; the one-off two-finger hint. */
    panHintLabel?: string | undefined;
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
    alt,
    interactive = true,
    upgrade = 'hydrate',
    exploreLabel = 'Explore the map',
    panHintLabel,
    unavailableLabel,
    class: className,
  }: Props = $props();

  // Set on mount at the earliest, which never runs during SSR — so the first
  // painted frame is always the raster, on the server and on the client alike.
  let upgraded = $state(false);
  // Only a press of the explore button moves focus; the other modes swap
  // under a reader who may be elsewhere on the page.
  let pressed = $state(false);

  onMount(() => {
    if (upgrade === 'hydrate') upgraded = true;
  });

  // The margin starts the download a little before the map scrolls in.
  const upgradeWhenVisible: Attachment<HTMLElement> = (node) => {
    if (upgrade !== 'visible') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        upgraded = true;
        observer.disconnect();
      },
      { rootMargin: '200px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  };

  const focusWhenPressed: Attachment<HTMLElement> = (node) => {
    if (pressed) node.focus();
  };

  const explore = () => {
    pressed = true;
    upgraded = true;
  };
</script>

{#if interactive && upgraded}
  <DynamicMap
    {accessToken}
    {style}
    {camera}
    {height}
    label={alt}
    class={className}
    tabindex={-1}
    {@attach focusWhenPressed}
    {...panHintLabel === undefined ? {} : { panHintLabel }}
    {...unavailableLabel === undefined ? {} : { unavailableLabel }}
  />
{:else if interactive && upgrade === 'interaction'}
  <div class="relative grid w-fit max-w-full">
    <StaticMap
      {style}
      view={{ kind: 'camera', camera }}
      {width}
      {height}
      {accessToken}
      {alt}
      class={className}
    />
    <button
      type="button"
      class="group absolute inset-0 flex cursor-pointer items-end justify-end p-3"
      onclick={explore}
    >
      <span class="btn btn-sm btn-neutral shadow-lg group-focus-visible:outline-2">{exploreLabel}</span>
    </button>
  </div>
{:else}
  <StaticMap
    {style}
    view={{ kind: 'camera', camera }}
    {width}
    {height}
    {accessToken}
    {alt}
    class={className}
    {@attach upgradeWhenVisible}
  />
{/if}
