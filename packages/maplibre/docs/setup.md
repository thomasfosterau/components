# Setting up `@thomasfosterau/components-maplibre`

```sh
pnpm add @thomasfosterau/components-maplibre @thomasfosterau/components maplibre-gl \
  effect @thomasfosterau/effect-ext
```

## The worker

MapLibre parses tiles in a web worker, and only your bundler knows where that file ends up, so `DynamicMap`, `Map` and `createMaplibreEngine` require its URL. With Vite, which SvelteKit uses:

```ts
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
```

For other bundlers, see MapLibre's [installation guide](https://maplibre.org/maplibre-gl-js/docs/). MapLibre keeps one worker URL per page, so pass the same one everywhere. A `Content-Security-Policy` has to allow it in `worker-src`.

## Peer requirements

| Package | Range | Why |
| --- | --- | --- |
| `maplibre-gl` | `^6.23.1`, **required** | Reached only through a dynamic `import()` when a live map mounts, so it lands in the chunk for the route that renders one and nowhere else. |
| `svelte` | `^5.40.0` | A declared peer. The components are compiled by your build, not pre-compiled. |
| `@thomasfosterau/components` | the minor released alongside it (`^0.x.0`), **required** | A peer, so the map shares your app's copy. |
| `@thomasfosterau/effect-ext`, `effect` | `^0.16.0`, `^4.2.0`, **required** | `@thomasfosterau/components/maps` checks GeoJSON with their schemas. Your code never has to touch either. |
| `tailwindcss`, `daisyui` | `^4.0.0`, `^5.0.0` | Not declared, but **required**: the components emit their classes and ship none. |

## Tailwind sources

```css
@import 'tailwindcss';
@source '../node_modules/@thomasfosterau/components/dist';
@source '../node_modules/@thomasfosterau/components-maplibre/dist';
```

## Styles

`style` takes the URL of any [MapLibre style document](https://maplibre.org/maplibre-style-spec/): `{ kind: 'url', url }`. A key your tile provider needs goes in that URL. A `mapbox://` URL does not work here; use `@thomasfosterau/components-mapbox` for those.

## The picture before the map

`Map` shows `placeholder`, an image URL, until the live map has painted. MapLibre has no static-image service, so make the picture yourself: a screenshot of the same view at `width` × `height`.
