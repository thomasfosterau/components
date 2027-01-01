# @thomasfosterau/components-maplibre

## 0.19.0

### Patch Changes

- Updated dependencies [9d31a56]
  - @thomasfosterau/components@0.19.0

## 0.18.0

### Patch Changes

- Updated dependencies [d5d4a6a]
  - @thomasfosterau/components@0.18.0

## 0.17.0

### Minor Changes

- 03cb5b4: **Breaking:** the packages need Svelte 5.56.5 or later (was 5.40). Their components now use declaration tags (`{const … = $derived(…)}`) in place of the deprecated `{@const}`, and your build compiles them, so an older Svelte can't parse them.
- cdaa36f: The packages are built with `@sveltejs/package` 4, which puts runtime files in `dist/src/` and declarations in `dist/types/`. Imports don't change. If your Tailwind `@source` names a family's directory, add `src`: `@thomasfosterau/components/dist/fields` becomes `@thomasfosterau/components/dist/src/fields`. An `@source` on the whole `dist/` still works.

### Patch Changes

- Updated dependencies [6b60880]
- Updated dependencies [6b60880]
- Updated dependencies [6f839ee]
- Updated dependencies [6f839ee]
- Updated dependencies [d62c0f2]
- Updated dependencies [03cb5b4]
- Updated dependencies [cdaa36f]
  - @thomasfosterau/components@0.17.0

## 0.16.0

### Minor Changes

- 2aabe6c: First public release of `@thomasfosterau/components-maplibre`, the MapLibre GL engine for `@thomasfosterau/components/maps`: `DynamicMap` and `Map` wired to a `maplibre-gl` (required peer) `MapEngine`, with styles by URL (`{ kind: 'url', url }`), a caller-supplied `placeholder` picture for `Map` (MapLibre has no static-image API), and `MapEditor`/`MapShapeView` re-exported from core. The package was merged private; it is made public now that its npm trusted publisher is being configured.

### Patch Changes

- Updated dependencies [cc168e8]
- Updated dependencies [953db93]
  - @thomasfosterau/components@0.16.0
