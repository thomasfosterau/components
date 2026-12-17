<!-- @component
A map as one raster image from the Mapbox Static Images API.
-->
<!--
  StaticMap — a map as one raster from the Mapbox Static Images API.

  The cheap half of the pair: an `<img>`, no JavaScript, no WebGL, renders on
  the server and in a `<noscript>`. A map surface starts here and upgrades to
  `DynamicMap` only where panning is the point.

  It sets a 2x `srcset` entry beside the 1x `src`, so a high-density display
  fetches the retina raster and any other display does not. It is
  `loading="lazy"` and `decoding="async"` unless the caller passes otherwise
  (`loading="eager"` for a map above the fold). `src`, `srcset`, `width`, `height` and
  `style` are not passable (the last is the MAP style here); every other native
  `<img>` attribute is spread onto the element, and `class` is merged last.

  ## ARIA contract

  `alt` is REQUIRED rather than defaulted to `""`. A map is content — it says
  where something is — and a decorative empty alt on it silently withholds that
  from a reader who cannot see it. Where the map really is decoration beside a
  written address, the caller passes `""` deliberately, and the `<img>` drops
  out of the accessibility tree as it should.
-->
<script lang="ts">
  import type { HTMLImgAttributes } from 'svelte/elements';
  import { staticMapUrl, type StaticView } from './static-url.ts';
  import type { MapStyle } from './types.ts';

  // `style` is omitted from the spread because this component's `style` prop is
  // the MAP style, not the element's inline CSS — one of the two has to give,
  // and renaming the map one would diverge from every other component here.
  interface Props
    extends Omit<
      HTMLImgAttributes,
      'src' | 'srcset' | 'alt' | 'width' | 'height' | 'class' | 'style'
    > {
    /** The Mapbox style: its account (`mapbox` for the stock styles) and id. */
    style: MapStyle;
    /** A camera, a bounding box to fit, or `auto` to frame the overlay. */
    view: StaticView;
    /** CSS pixels; also the intrinsic size, so the box is reserved up front. */
    width: number;
    /** CSS pixels; also the intrinsic height. */
    height: number;
    /** A public-scope Mapbox token — safe in a URL by design. */
    accessToken: string;
    /** What this map tells the reader; `''` only where it is decoration. */
    alt: string;
    /** A GeoJSON overlay drawn onto the raster. */
    overlay?: unknown | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let {
    style,
    view,
    width,
    height,
    accessToken,
    alt,
    overlay,
    class: className,
    ...rest
  }: Props = $props();

  const request = $derived({
    style,
    view,
    width,
    height,
    accessToken,
    ...(overlay === undefined ? {} : { overlay }),
  });
  const src = $derived(staticMapUrl(request));
  // The 2× raster costs a second request only on a display that can show it.
  const srcset = $derived(`${src} 1x, ${staticMapUrl({ ...request, retina: true })} 2x`);
</script>

<img
  loading="lazy"
  decoding="async"
  {...rest}
  {src}
  {srcset}
  {alt}
  {width}
  {height}
  class={['h-auto max-w-full', className]}
/>
