# @thomasfosterau/components-mapbox

The [Mapbox GL](https://docs.mapbox.com/mapbox-gl-js/) engine for [`@thomasfosterau/components/maps`](https://github.com/thomasfosterau/components/blob/trunk/packages/components/docs/maps.md): a static raster, the interactive surface, the one that upgrades from the first to the second, and compatibility re-exports of the engine-neutral plan editor and GeoJSON seam.

It is a separate package so that an application that renders no map never installs `mapbox-gl`.

## Install

```sh
pnpm add @thomasfosterau/components-mapbox @thomasfosterau/components mapbox-gl \
  effect @thomasfosterau/effect-ext
```

`mapbox-gl` (`^3.33.0`), `effect` and `@thomasfosterau/effect-ext` are required peers. The engine's stylesheet is imported by `MapboxEngine.create`; you do not import it. Add this package's `dist/` to Tailwind's `@source` beside the core library's. Peers and the CSS are in the [setup guide](https://github.com/thomasfosterau/components/blob/trunk/packages/mapbox/docs/setup.md).

## Example

```svelte
<script lang="ts">
  import { Map } from '@thomasfosterau/components-mapbox';

  let { accessToken }: { accessToken: string } = $props();
</script>

<Map
  {accessToken}
  style={{ username: 'mapbox', styleId: 'outdoors-v12' }}
  camera={{ centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 }}
  width={640}
  height={360}
  alt="The site's location in Melbourne"
/>
```

## Exports

Everything comes from the package root. Props, snippets and ARIA are in each component's doc comment.

| Export | What it is |
| --- | --- |
| `StaticMap` | One raster from the Mapbox Static Images API; no JavaScript, renders on the server |
| `DynamicMap` | The core interactive map wired to a Mapbox engine, with a fallback when WebGL is unavailable; accepts Mapbox and neutral style forms |
| `MapboxEngine`, `createMapboxEngine` | The Mapbox implementation of the core `MapEngine` contract, for use with `@thomasfosterau/components/maps` directly |
| `Map` | The raster first, the live map on hydration, in view, or when the reader asks (`upgrade`) |
| `MapEditor` | A plan-drawing surface for areas, paths and points |
| `MapShapeView` | How one plan shape is drawn (`<g>` inside an `<svg>`) |
| `staticMapUrl` | The Static Images API URL as a plain function |
| `blankShape`, `shapeAt`, `vertexAt`, `dragShape`, `insertVertex`, `removeVertex`, and the rest of the shape geometry | Pure functions over `MapShape` |
| `geoFrame`, `geometryFrame`, `geometryShapes`, `shapesGeometry`, `canvasFromGeo`, `geoFromCanvas` | The GeoJSON seam |
| `LngLat`, `BoundingBox`, `MapStyle`, `DynamicMapStyle`, `NeutralMapStyle`, `MapCamera`, `MapEngine`, `MapShape`, `MapEdit`, `GeoGeometry`, `GeoFrame` and related types | Types |

## Guides

- [Engine-neutral maps and the engine contract](https://github.com/thomasfosterau/components/blob/trunk/packages/components/docs/maps.md)
- [Setup and peers](https://github.com/thomasfosterau/components/blob/trunk/packages/mapbox/docs/setup.md)
- [The plan editor](https://github.com/thomasfosterau/components/blob/trunk/packages/mapbox/docs/plan-editor.md)
- [The GeoJSON seam](https://github.com/thomasfosterau/components/blob/trunk/packages/mapbox/docs/geojson.md)

## License

MIT © Thomas Foster
