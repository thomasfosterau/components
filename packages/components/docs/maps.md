# Engine-neutral maps

`@thomasfosterau/components/maps` contains the interactive `DynamicMap`, the plan editor and shape renderer, the shape geometry, and the GeoJSON conversion seam. It has no dependency or peer on `mapbox-gl`, `maplibre-gl`, or any other map engine. It does need two of the package's optional peers, `effect` (`^4.2.0`) and `@thomasfosterau/effect-ext` (`^0.16.0`), whose GeoJSON schemas it checks a geometry with; nothing you pass in or get back is an Effect type. The root barrel does not re-export this entry.

## Supplying an engine

A page supplies an engine explicitly with the `engine` prop:

```svelte
<script lang="ts">
  import { DynamicMap } from '@thomasfosterau/components/maps';
  import { createMapboxEngine } from '@thomasfosterau/components-mapbox';

  const engine = createMapboxEngine({ accessToken: 'pk.public-scope-token' });
  const camera = { centre: { longitude: 144.963, latitude: -37.814 }, zoom: 13 };
</script>

<DynamicMap
  {engine}
  {camera}
  style={{ kind: 'url', url: 'mapbox://styles/mapbox/outdoors-v12' }}
  label="The site's location"
/>
```

The prop is deliberate. An engine instance owns one map's lifecycle, so a context value would encourage sharing stateful instances between maps and hide which implementation a route uses. An Effect layer would add a control-type requirement to an otherwise plain Svelte API without improving this one-object dependency. The prop keeps selection visible, supports different engines on one page, and lets an engine package load its implementation lazily from `create`.

`@thomasfosterau/components-mapbox` also exports a `DynamicMap` wrapper that creates this engine from its existing `accessToken` prop. Existing Mapbox imports therefore need no changes. Its `style` accepts both the original `{ username, styleId }` form and the neutral `{ kind: 'url', url }` form. `StaticMap`, `staticMapUrl`, and the raster-upgrading `Map` remain Mapbox-only and retain the original style form.

`@thomasfosterau/components-maplibre` does the same for MapLibre GL, which needs no account or token.

## Choosing an engine package

|  | [`components-mapbox`](../../mapbox/README.md) | [`components-maplibre`](../../maplibre/README.md) |
| --- | --- | --- |
| Engine peer | `mapbox-gl` | `maplibre-gl` |
| Styles | Mapbox styles, by account and id, or a URL | Any MapLibre style document, by URL |
| Needs | A Mapbox access token | Your bundler's URL for MapLibre's worker |
| Static maps | `StaticMap`, from Mapbox's Static Images API | None; `Map` takes a picture you supply |

Both export a `Map` that shows a picture first and upgrades to the live map. Each builds it from this entry's `UpgradingMap`, which takes the two halves as snippets, so an engine of your own can do the same.

## Engine contract

`MapEngine` is one stateful engine instance per rendered map:

- `create(element, options)` creates the map on the supplied HTML element and may return a promise. `options` carries the neutral style, initial camera, initial sources and layers, and gesture-hint labels. Initial sources and layers are installed before the engine reports `load`.
- `on(event, listener)` subscribes to `load`, `error`, or `camera` events and returns an unsubscribe function. Subscriptions may be registered before `create`.
- `setView(camera)`, `panBy(x, y)`, and `zoomBy(delta)` change the view; `panBy` moves it `x` CSS pixels right and `y` down. `addSource`, `removeSource`, `addLayer`, and `removeLayer` mutate the drawn data. These methods require a created, non-destroyed engine; call them after `load` when the implementation needs a ready style.
- `destroy()` tears down the map and is idempotent. An engine is not reused after destruction; create a new instance for a remount.

`DynamicMap` reads `engine`, `style`, `camera`, `sources`, and `layers` once at mount. Use a keyed remount to replace those initial values, or retain the engine and call its view/source/layer methods after `load`. `onSettle` runs once after `load` or after creation fails. `onCameraChange` reports camera events, and `onError` reports engine errors and creation failures.

Styles are engine-neutral URLs:

```ts
const style = { kind: 'url', url: 'https://example.test/map-style.json' } as const;
```

The URL's format and any credentials needed to fetch it belong to the engine, not the core component.

## Accessibility and keyboard

The live map is a focusable `role="application"` region named by `label` (default `"Map"`). Arrow keys move the view in their own direction by 40 CSS pixels, Shift plus an arrow by 160, and `+`, `=`, and `-` zoom through the engine. A caller's `onkeydown` runs first; preventing its default leaves the key to the caller. `tabindex` defaults to `0` and can be overridden through the native attributes.

If engine creation fails, the region is replaced by the readable `unavailableLabel` sentence rather than left as an empty rectangle. Hint labels and all other user-facing strings remain props with English defaults. `UpgradingMap` keeps its picture as the static alternative and its shared `alt` name across the upgrade.

## Plan editing and GeoJSON

`MapEditor`, `MapShapeView`, `MapShape`, the shape functions, `GeoGeometry`, and the GeoJSON/canvas conversion functions now live in `@thomasfosterau/components/maps`. They use the sibling `/canvas` implementation internally and need no GL library. `@thomasfosterau/components-mapbox` re-exports them so existing imports continue to work.

See the [plan editor](../../mapbox/docs/plan-editor.md) and [GeoJSON seam](../../mapbox/docs/geojson.md) guides for the editing and exact round-trip contracts.

## Testing an engine

`@thomasfosterau/components/testing` exports `TestMapEngine`, `createTestMapEngine`, and `testMapEngineContract`. The double records calls, stores sources and layers, reports load/camera events, and exposes a lifecycle snapshot; abstract components can therefore be tested without either GL library.

Every engine package runs the same integration contract suite with its GL collaborator mocked:

```ts
import { test } from 'vite-plus/test';
import { testMapEngineContract } from '@thomasfosterau/components/testing';
import { createMapboxEngine } from '@thomasfosterau/components-mapbox';

testMapEngineContract(
  'Mapbox engine',
  () => {
    const engine = createMapboxEngine({ accessToken: 'pk.test' });
    return { engine, snapshot: () => engine.snapshot() };
  },
  test,
);
```

The suite checks creation, initial and mutated sources/layers, load and camera events, view methods, idempotent destruction, and rejection of work after destruction. The harness's `snapshot()` reports the engine's current source and layer ids so the same assertions apply to the double and a concrete adapter.
