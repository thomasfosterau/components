# @thomasfosterau/components-maplibre

The [MapLibre GL](https://maplibre.org/maplibre-gl-js/docs/) engine for [`@thomasfosterau/components/maps`](https://github.com/thomasfosterau/components/blob/trunk/packages/components/docs/maps.md): interactive maps from any MapLibre style, including self-hosted tiles, with no account or token.

It is a separate package so that an application that renders no map never installs `maplibre-gl`. For Mapbox styles and static maps, use [`@thomasfosterau/components-mapbox`](https://github.com/thomasfosterau/components/blob/trunk/packages/mapbox/README.md).

## Install

```sh
pnpm add @thomasfosterau/components-maplibre @thomasfosterau/components maplibre-gl \
  effect @thomasfosterau/effect-ext
```

`maplibre-gl` (`^6.23.1`), `effect` and `@thomasfosterau/effect-ext` are required peers. The engine's stylesheet is imported by the engine; you do not import it. Add this package's `dist/` to Tailwind's `@source` beside the core library's. The worker, peers and CSS are in the [setup guide](https://github.com/thomasfosterau/components/blob/trunk/packages/maplibre/docs/setup.md).

## Example

```svelte
<script lang="ts">
  import { DynamicMap } from '@thomasfosterau/components-maplibre';
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
</script>

<DynamicMap
  {workerUrl}
  style={{ kind: 'url', url: 'https://demotiles.maplibre.org/style.json' }}
  camera={{ centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 }}
  label="The site's location in Melbourne"
/>
```

## Exports

Everything comes from the package root. Props and ARIA are in each component's doc comment.

| Export | What it is |
| --- | --- |
| `DynamicMap` | The core interactive map wired to a MapLibre engine, with a fallback when WebGL is unavailable |
| `Map` | A picture you supply (`placeholder`) first, the live map on hydration, in view, or when the reader asks (`upgrade`) |
| `MaplibreEngine`, `createMaplibreEngine` | The MapLibre implementation of the core `MapEngine` contract, for use with `@thomasfosterau/components/maps` directly |
| `MapEditor`, `MapShapeView`, the shape geometry and the GeoJSON seam | Re-exported from `@thomasfosterau/components/maps` |

## License

MIT © Thomas Foster
