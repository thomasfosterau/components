# @thomasfosterau/components-mapbox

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

### Patch Changes

- Updated dependencies [cc168e8]
- Updated dependencies [953db93]
  - @thomasfosterau/components@0.16.0

## 0.15.0

### Minor Changes

- 5b4270b: `/maps` checks GeoJSON with the schemas of `@thomasfosterau/effect-ext`, so it now needs `effect` (`^4.2.0`) and `@thomasfosterau/effect-ext` (`^0.16.0`). They are optional peers of `@thomasfosterau/components`, whose other entries don't need `effect-ext`, and required peers of the map engine packages. The public types are unchanged and hold no Effect type.

  `geometryShapes()` also reports `NaN`, infinite and single-number positions as `malformed` wherever they are in the geometry, a hole included, and reads a `Multi…` geometry with no members as nothing to edit instead of as `malformed`.

### Patch Changes

- Updated dependencies [5b4270b]
  - @thomasfosterau/components@0.15.0

## 0.14.2

### Patch Changes

- Updated dependencies [007d2a9]
  - @thomasfosterau/components@0.14.2

## 0.14.1

### Patch Changes

- Updated dependencies [7d1d657]
  - @thomasfosterau/components@0.14.1

## 0.14.0

### Patch Changes

- f04fd56: `DynamicMap`'s arrow keys move the view in their own direction again. Since the engine contract arrived they moved it the opposite way.
- f04fd56: `/maps` adds `UpgradingMap`, which shows a picture of a map first and swaps in the live one on hydration, in view, or when the reader asks. It takes both halves as snippets, for engine packages to build a `Map` on. `components-mapbox`'s `Map` now uses it, with no change to its props or behaviour.
- Updated dependencies [d90a6b7]
- Updated dependencies [f04fd56]
- Updated dependencies [d49938d]
- Updated dependencies [181bae5]
- Updated dependencies [16e445f]
- Updated dependencies [f62d75e]
- Updated dependencies [f04fd56]
- Updated dependencies [522e6a5]
- Updated dependencies [ef16081]
- Updated dependencies [ab456d2]
  - @thomasfosterau/components@0.14.0

## 0.13.2

### Patch Changes

- Updated dependencies [21c8442]
  - @thomasfosterau/components@0.13.2

## 0.13.1

### Patch Changes

- Updated dependencies [75846c7]
  - @thomasfosterau/components@0.13.1

## 0.13.0

### Minor Changes

- 9db40f1: Add an engine-neutral `/maps` entry with an explicit `MapEngine` prop, neutral URL styles, keyboard and accessibility behavior, plan editing, and the GeoJSON seam. Add `/testing` with a map-engine double and shared contract suite. Implement the contract in `@thomasfosterau/components-mapbox` while preserving its existing components, exports, access-token prop, and Mapbox style form.

### Patch Changes

- Updated dependencies [9db40f1]
- Updated dependencies [1b350d8]
- Updated dependencies [df12a1e]
- Updated dependencies [8b84b74]
  - @thomasfosterau/components@0.13.0

## 0.12.0

### Minor Changes

- b3ddbdb: Breaking: callback props follow one naming rule. Lower case is kept for real DOM events; component callbacks are camelCase. Rename at call sites:

  - `Switch`: `onChange` → `onCheckedRequest` (it still returns the accepted value)
  - `HotkeyInput`: `onchange` → `onValueChange`
  - `SearchInput`: `onInput` → `onQueryChange` (the native `oninput` is unchanged)
  - `VectorCanvas`: `onfocuschange` → `onFocusChange`, `onviewportchange` → `onViewportChange`, `oninteract` → `onInteract`
  - `MapEditor`: `onchange` → `onDocChange`, `onviewportchange` → `onViewportChange`
  - `DynamicMap`: `onsettle` → `onSettle`

- da441dd: `DynamicMap` (and `Map`'s live map) uses Mapbox's `cooperativeGestures` instead of its own scroll-zoom toggling and hint overlay: the wheel zooms with Ctrl/⌘ held, and two fingers move the map on touch, which one finger used to do. Mapbox draws the hint. New `zoomHintLabel` and `zoomHintMacLabel` props localise the desktop hint beside `panHintLabel`.

### Patch Changes

- 99b80bd: `Combobox` and `TagsInput` show their pending state from the first keystroke, through the debounce, and clearing the query also clears a previous search error. Map style ids are URL-encoded in static map URLs and in the live map's style URL, and `DynamicMap` documents `accessToken`, `style` and `camera` as read once, at mount. `OverflowItemAttributes`' optional members accept `undefined`.
- Updated dependencies [99b80bd]
- Updated dependencies [b3ddbdb]
- Updated dependencies [d266baf]
- Updated dependencies [30864c3]
- Updated dependencies [08f1d76]
- Updated dependencies [20747e9]
- Updated dependencies [0567637]
- Updated dependencies [492019a]
- Updated dependencies [d11c7e7]
- Updated dependencies [ec421b8]
- Updated dependencies [cbb9f2b]
- Updated dependencies [e882bb1]
  - @thomasfosterau/components@0.12.0

## 0.11.1

### Patch Changes

- Updated dependencies [4835365]
  - @thomasfosterau/components@0.11.1

## 0.11.0

### Minor Changes

- 112cc6a: Hotkeys: a chord recorded by `HotkeyInput` now fires on the same key press. The matcher reads a letter or digit from the physical key when Alt or Shift composes another character, as the recorder does, so `alt+k` fires on Option+K on a Mac and `$mod+shift+1` on Ctrl+Shift+1. Shift is now part of a letter, digit or named-key chord: `$mod+k` no longer fires on Ctrl/⌘+Shift+K, so it can't shadow `$mod+shift+k`. If you relied on `$mod+k` also catching the Shift variant, register `$mod+shift+k` as well. A punctuation chord such as `$mod+?` still matches with Shift held, since the character carries it. With a modifier held on a non-Latin-letter key, `HotkeyInput` records the layout's Latin letter where there is one (`$mod+a` on an AZERTY keyboard's A key) and the physical key otherwise.

  `Slider`: `snap` keeps a step or minimum written in exponent form (`1e-7`) on its grid instead of rounding every value to an integer.

  Formatting components (`DateTime`, `NumberFormat`, `RelativeTime`, `StatTile`, `ProgressBar`, `Pagination` and the rest) share one `Intl` formatter per locale and options instead of building their own, which cuts the cost of a list of them on the server and at hydration.

  The `@thomasfosterau/effect-forms-svelte` optional peer now admits `^0.6.0` and `^0.7.0` as well as `^0.4.2`. The getting-started guide shows how to point Tailwind's `@source` at only the families an app uses.

  Maps: `Map` keeps its static raster over the live map until the map has painted (or failed), rather than replacing it with an empty box on mount. While it covers the live map, the raster is hidden from assistive tech. `DynamicMap` loads Mapbox GL and its stylesheet in parallel and takes an `onsettle` callback, called when the map first paints or fails. `StaticMap` lets a caller override `loading` and `decoding`, and `Map` takes `eager` for a map above the fold.

### Patch Changes

- Updated dependencies [112cc6a]
  - @thomasfosterau/components@0.11.0

## 0.10.1

### Patch Changes

- Updated dependencies [54a22bc]
  - @thomasfosterau/components@0.10.1

## 0.10.0

### Patch Changes

- f6c266b: `VirtualList` follows its scroller, and `DynamicMap` loads its map, from attachments instead of effects. No change in behaviour.
- Updated dependencies [7c1846b]
- Updated dependencies [c144765]
- Updated dependencies [5575722]
- Updated dependencies [5891860]
- Updated dependencies [73d5fde]
- Updated dependencies [a3b2638]
- Updated dependencies [f092fd7]
- Updated dependencies [f93cd7e]
- Updated dependencies [d781d96]
- Updated dependencies [f6c266b]
- Updated dependencies [35a657d]
- Updated dependencies [0dd3c74]
- Updated dependencies [b959abf]
- Updated dependencies [1eeef8b]
- Updated dependencies [6cd1dd8]
- Updated dependencies [bfeb7b8]
- Updated dependencies [3101a72]
- Updated dependencies [76712a6]
- Updated dependencies [b4ec1f4]
- Updated dependencies [85584df]
- Updated dependencies [1ff4727]
- Updated dependencies [0abde45]
  - @thomasfosterau/components@0.10.0

## 0.4.0

### Minor Changes

- 0b7122f: `Map` takes `upgrade`: `'hydrate'` (the default, as before), `'visible'` (once the raster nears the viewport) or `'interaction'` (only when the reader presses an explore button over the raster, named by the new `exploreLabel` prop, after which focus moves to the live map). With `'interaction'`, a page whose reader never touches the map downloads no Mapbox GL code.

### Patch Changes

- Updated dependencies [843b0fc]
- Updated dependencies [3cd48b0]
- Updated dependencies [939729d]
- Updated dependencies [be4c516]
- Updated dependencies [15de1e9]
- Updated dependencies [1125916]
- Updated dependencies [e5d8835]
- Updated dependencies [84ad6e7]
- Updated dependencies [82fdcc7]
- Updated dependencies [4631608]
- Updated dependencies [992085c]
- Updated dependencies [bb3c792]
- Updated dependencies [214aff8]
- Updated dependencies [5270597]
- Updated dependencies [3f039d2]
- Updated dependencies [15865e1]
- Updated dependencies [ddfb2e4]
- Updated dependencies [ffd1785]
- Updated dependencies [8cb0529]
- Updated dependencies [a80e518]
- Updated dependencies [c8e4a0b]
- Updated dependencies [64efd1e]
- Updated dependencies [589b688]
- Updated dependencies [296948b]
- Updated dependencies [9c95ba7]
- Updated dependencies [9d80cae]
- Updated dependencies [ee1ef27]
- Updated dependencies [37f128d]
- Updated dependencies [8274dfd]
- Updated dependencies [550d0f6]
- Updated dependencies [134dcaf]
- Updated dependencies [fe26462]
- Updated dependencies [0d4049f]
- Updated dependencies [d004630]
- Updated dependencies [fbfae62]
- Updated dependencies [5cd6e39]
- Updated dependencies [0af9dd8]
- Updated dependencies [0764a10]
- Updated dependencies [5c8b0b5]
- Updated dependencies [2ea6165]
- Updated dependencies [503ef48]
- Updated dependencies [2451869]
- Updated dependencies [94d57d2]
- Updated dependencies [b38742b]
- Updated dependencies [284fa8f]
- Updated dependencies [8d777d9]
- Updated dependencies [b517d40]
- Updated dependencies [b56855b]
- Updated dependencies [91705d7]
- Updated dependencies [9b23609]
- Updated dependencies [63572c4]
- Updated dependencies [45489fa]
- Updated dependencies [d29e4e8]
- Updated dependencies [5b1033d]
- Updated dependencies [0025cdf]
- Updated dependencies [706440e]
- Updated dependencies [b199a62]
- Updated dependencies [2e00a32]
  - @thomasfosterau/components@0.9.0

## 0.3.1

### Patch Changes

- Updated dependencies [b7a1ba7]
- Updated dependencies [9c69ac6]
  - @thomasfosterau/components@0.8.0

## 0.3.0

### Minor Changes

- ff8415c: `@thomasfosterau/components` is now a required peer (`^` the minor released alongside) instead of an exact-version dependency. Apps no longer get a second, nested copy of the library, so `getComponentsContext()` inside a map or the import mapper reads the context the app set. Add `@thomasfosterau/components` to your app's dependencies if it isn't there already.

### Patch Changes

- 6905c5d: Fewer `$effect`s: client-only checks (`ShareButton`, `ThemeToggle`, `HotkeyBadge`, `HotkeyInput`, `ColorEditor`, mapbox `Map`) run in `onMount`, `CodeBlock` watches its overflow from an attachment, `CopyButton` clears its timer in `onDestroy`, and `JsonView`'s search status is a writable `$derived`. Behaviour is unchanged.
- Updated dependencies [56601cd]
- Updated dependencies [c79891e]
- Updated dependencies [6905c5d]
- Updated dependencies [e9a4df3]
- Updated dependencies [8e9d718]
- Updated dependencies [2197c46]
- Updated dependencies [505b1a6]
- Updated dependencies [c426332]
  - @thomasfosterau/components@0.7.0

## 0.2.4

### Patch Changes

- Updated dependencies [60670af]
- Updated dependencies [f1a2f2a]
- Updated dependencies [d4fe23c]
- Updated dependencies [6cd7761]
- Updated dependencies [9c8af3a]
- Updated dependencies [a6ad4a8]
- Updated dependencies [ae9b7d7]
- Updated dependencies [2e354e6]
- Updated dependencies [59f1c28]
- Updated dependencies [3271f8f]
- Updated dependencies [f8aa21b]
- Updated dependencies [d3c1666]
- Updated dependencies [fdcbd27]
- Updated dependencies [0a82fb5]
- Updated dependencies [b50db11]
- Updated dependencies [dd5319f]
- Updated dependencies [a51fdeb]
- Updated dependencies [b2e8ee9]
- Updated dependencies [684d819]
- Updated dependencies [d01e05d]
- Updated dependencies [39364aa]
- Updated dependencies [ea3cdab]
- Updated dependencies [f824a20]
- Updated dependencies [2c817b2]
- Updated dependencies [e222d5a]
- Updated dependencies [f32fec3]
- Updated dependencies [342cd03]
- Updated dependencies [34c468a]
- Updated dependencies [3b92866]
- Updated dependencies [9a6b27d]
- Updated dependencies [4c70d14]
- Updated dependencies [49b5920]
- Updated dependencies [2969546]
- Updated dependencies [b2eb1fa]
- Updated dependencies [30844df]
- Updated dependencies [e421d3c]
- Updated dependencies [c62be79]
- Updated dependencies [00db84b]
- Updated dependencies [0e8b534]
- Updated dependencies [13c721d]
- Updated dependencies [4624c8c]
- Updated dependencies [ce73d7c]
- Updated dependencies [a5ba176]
- Updated dependencies [e6c8bf1]
- Updated dependencies [3ec1235]
- Updated dependencies [0c8f554]
- Updated dependencies [c86fc94]
- Updated dependencies [d92e77e]
- Updated dependencies [66faf09]
- Updated dependencies [eea1462]
- Updated dependencies [cf78de2]
- Updated dependencies [1a298e1]
- Updated dependencies [dda5946]
- Updated dependencies [d60320a]
- Updated dependencies [ccf4b05]
  - @thomasfosterau/components@0.6.0

## 0.2.3

### Patch Changes

- f335320: Tidy doc comments: drop issue references and update guide links to their new locations.
- Updated dependencies [dfaf918]
- Updated dependencies [a8e4098]
- Updated dependencies [89ba5de]
- Updated dependencies [72bf89d]
- Updated dependencies [2690757]
- Updated dependencies [532a1e8]
- Updated dependencies [330879b]
- Updated dependencies [c58b512]
- Updated dependencies [e3ab0d1]
- Updated dependencies [26046a3]
- Updated dependencies [f335320]
- Updated dependencies [9c1a899]
  - @thomasfosterau/components@0.5.0

## 0.2.2

### Patch Changes

- Updated dependencies [4f209db]
  - @thomasfosterau/components@0.4.0

## 0.2.1

### Patch Changes

- 68e2369: Ship `CHANGELOG.md` in the published tarball, so the release notes can be read from `node_modules`.
- 73b78ad: Move README-only detail (pointer gestures, GeoJSON import and export behaviour, the static URL builder, setup notes) into the components' and functions' doc comments.
- Updated dependencies [9f53870]
- Updated dependencies [7aa2738]
- Updated dependencies [86bacc2]
- Updated dependencies [cb3f67b]
- Updated dependencies [ef9e721]
- Updated dependencies [6db0d60]
- Updated dependencies [68e2369]
- Updated dependencies [b54bc28]
- Updated dependencies [39fd56a]
- Updated dependencies [79bca1b]
- Updated dependencies [f7555c3]
- Updated dependencies [997267f]
- Updated dependencies [3db54ca]
- Updated dependencies [a38ca26]
- Updated dependencies [3b25d65]
- Updated dependencies [75ab32f]
- Updated dependencies [f1879e3]
- Updated dependencies [3eb8680]
- Updated dependencies [354da77]
- Updated dependencies [d430bea]
- Updated dependencies [a8e5d40]
- Updated dependencies [7bcf07d]
- Updated dependencies [bbfa889]
- Updated dependencies [0ca5f78]
- Updated dependencies [dd816c5]
- Updated dependencies [bcf17cb]
- Updated dependencies [358def9]
- Updated dependencies [02c9a15]
- Updated dependencies [4ae400f]
- Updated dependencies [ee91c53]
- Updated dependencies [97ca323]
- Updated dependencies [3c3e3dd]
- Updated dependencies [0791dc5]
- Updated dependencies [3c5fead]
- Updated dependencies [10559d3]
- Updated dependencies [71fee82]
- Updated dependencies [f928c70]
- Updated dependencies [3f0a379]
- Updated dependencies [db4c330]
- Updated dependencies [9462b18]
- Updated dependencies [844c76f]
  - @thomasfosterau/components@0.3.0

## 0.2.0

### Minor Changes

- b160b83: `MapEditor` has a keyboard path to every pointer edit (#135, upstreamed from the owner's app). `]` / `[` step between shapes and, inside a shape, between its vertices and edge midpoints. Arrows move the shape or vertex a grid step, five with Shift; on a midpoint they add a vertex and move it. Enter / Space go into a shape's handles or add a vertex at a midpoint. Delete / Backspace remove a vertex. Escape steps back out, and with a drawing tool it finishes the outline at once. With a drawing tool, a cursor moved by the arrows places vertices on Enter. A held arrow is one undo step, with the same transform the matching pointer drag commits. The focused part is named through `aria-activedescendant`, and edits are announced in a polite status region.

  The copy is new props with English defaults: `keysDescription`, `shapeLabel`, `vertexLabel`, `midpointLabel`, `cursorLabel` and the `…Message` announcements. Coordinates are formatted with the new `locales` prop. `MapShapeView` gains `focus`, `focusId`, `focusLabel` and `focusVisible`.

  Also fixed: switching tool mid-outline now finishes the outline straight away instead of on the next press, and an Alt-click refused by the minimum-vertex rule no longer reports a no-op committed edit.

### Patch Changes

- bbabaef: Doc comments: every export's first sentence now stands alone in a hover, `MapShapeView`'s `selected` / `editable` state their `false` default, and `Map`'s `width` says it sizes the raster while the live map fills its container. The README is now a full API reference (shape geometry, the GeoJSON seam, static map URLs, every type), and its peer range and defaults match the source.
- 859327d: `package.json`'s `repository.directory` now names `packages/mapbox`, the directory the package actually lives in; it named one that does not exist.
- d729e10: Drop the redundant `| undefined` the type-aware lint flagged on optional parameters and on `StaticMapRequest.overlay` (`unknown` already includes it), and quote the package names that opened the `@thomasfosterau/charts` entry modules' doc comments, which a JSDoc reader took for tags. The declared types are unchanged.
- Updated dependencies [b160b83]
- Updated dependencies [f76d83f]
- Updated dependencies [bbabaef]
- Updated dependencies [9ced607]
- Updated dependencies [ce08e97]
- Updated dependencies [5da5d9e]
- Updated dependencies [d1ec8d4]
- Updated dependencies [fc2aca9]
- Updated dependencies [6f21c90]
- Updated dependencies [bbbd37f]
- Updated dependencies [1db2d3d]
- Updated dependencies [021f9e7]
- Updated dependencies [bbabaef]
- Updated dependencies [1de9ef8]
- Updated dependencies [0e6558e]
- Updated dependencies [fcd0f37]
- Updated dependencies [a2778bc]
- Updated dependencies [12d015e]
- Updated dependencies [1d66b79]
- Updated dependencies [3f71b80]
- Updated dependencies [088ea40]
- Updated dependencies [63b3124]
- Updated dependencies [5ad51fa]
- Updated dependencies [0741231]
- Updated dependencies [38f0c1c]
- Updated dependencies [42acc6a]
- Updated dependencies [6e647d0]
- Updated dependencies [8017613]
- Updated dependencies [123af69]
- Updated dependencies [d729e10]
- Updated dependencies [7343c77]
- Updated dependencies [1f00aaa]
- Updated dependencies [fcacde9]
- Updated dependencies [7df9874]
- Updated dependencies [e37a373]
- Updated dependencies [e930050]
  - @thomasfosterau/components@0.2.0

## 0.1.0

### Minor Changes

- bd7ecbd: Releases are published through npm Trusted Publishing (OIDC), from a protected `release` environment, instead of a long-lived `NPM_TOKEN`. The published tarballs are packed by pnpm, so `catalog:` and `workspace:*` specifiers resolve to real version ranges exactly as before; no change to either package's API.
- 08e02ed: Both packages declare the `svelte` peer as `^5.40.0` (raised from the unreleased `^5.30.1`). `@thomasfosterau/effect-forms-svelte@0.2.0`, the optional peer behind the `@thomasfosterau/components/entity-form` entry, declares `svelte` `^5.40.0`, so 5.40.0 was already the real floor for any consumer of that entry; both packages now declare it, so they stay on one floor. A consumer on svelte older than 5.40 gets a peer warning (or an install error under `strict-peer-dependencies`) and should upgrade svelte. No API change.
- 5fbc916: New package: the maps family, split out of `@thomasfosterau/components` into a sibling of its own.

  A component whose behaviour needs a specific third-party dependency lives in its own package adjacent to `packages/components`, so the core library stays free of it. Maps were the only family in the library with such a dependency — `mapbox-gl`, ~800 kB of WebGL — and it was carried as an "optional peer" of the whole library, a claim nothing in the workspace could check.

  - **Added** `@thomasfosterau/components-mapbox`, a single root entry point exporting `StaticMap`, `DynamicMap`, `Map`, `MapEditor` and `MapShapeView`, plus `staticMapUrl` and the GeoJSON ↔ canvas seam (`geoFrame`, `geometryFrame`, `canvasFromGeo`, `geoFromCanvas`, `geometryShapes`, `shapesGeometry`) and the shape geometry (`blankShape`, `dragShape`, `dragVertex`, `insertVertex`, `removeVertex`, `shapeAt`, `vertexAt`, …). The components, their props, their ARIA contracts and their behaviour are unchanged from `@thomasfosterau/components/maps`.
  - **`mapbox-gl` is now a REQUIRED peer** of this package rather than an optional peer of the core library. Installing this package is the decision to render a map. It is still reached only through `DynamicMap`'s dynamic `import()` inside a mount effect, so the engine lands in the chunk for the route that renders a live map and nowhere else.
  - **Depends on `@thomasfosterau/components`** for `MapEditor`'s pan/zoom/grid surface, reached through that package's published `/canvas` entry point.

  **Migrating:** `pnpm add @thomasfosterau/components-mapbox mapbox-gl`, change `@thomasfosterau/components/maps` to `@thomasfosterau/components-mapbox` at every import, and add `@source '…/node_modules/@thomasfosterau/components-mapbox/dist';` beside the existing `@source` line in your Tailwind entry. Nothing else changes.

### Patch Changes

- adc2b53: Every component now carries a `<!-- @component -->` summary, so editors show it on hover, and its props carry doc comments, including `@defaultValue` wherever a default is set. Exported helpers and class tables that had no doc comment now have one. No API change.
- 4443925: Every optional property of the exported record and option types now accepts an explicit `undefined`, so a caller compiled with `exactOptionalPropertyTypes` can forward its own optional fields (`{ year: reference.year }`) instead of spreading them conditionally: `Citation`, `Footnote`, `TipConfig`, `TipState`, `TipStoreOptions`, `CanvasElement`, `Transform` and `HistoryEntry` in `@thomasfosterau/components`, the members of `setComponentsContext`'s argument, and `MapCamera`, `MapShape` and `StaticMapRequest` in `@thomasfosterau/components-mapbox`. An explicit `undefined` reads as absent, as omitting the field does. No runtime change.
- 2493b82: Every optional prop these packages declare now accepts an explicit `undefined`, so a wrapper compiled with `exactOptionalPropertyTypes` can forward its own optional prop (`<NumberFormat {maximumFractionDigits}>`, `<DynamicMap {label}>`) instead of spreading it conditionally. An explicit `undefined` falls back to the prop's default, as omitting it does. No runtime change.
- Updated dependencies [adc2b53]
- Updated dependencies [5bdb819]
- Updated dependencies [4443925]
- Updated dependencies [8129ae0]
- Updated dependencies [bd7ecbd]
- Updated dependencies [2493b82]
- Updated dependencies [5fbc916]
- Updated dependencies [08e02ed]
  - @thomasfosterau/components@0.1.0
