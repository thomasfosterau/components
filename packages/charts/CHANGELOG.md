# @thomasfosterau/charts

## 0.19.0

No changes in this release.

## 0.18.0

No changes in this release.

## 0.17.0

### Minor Changes

- 03cb5b4: **Breaking:** the packages need Svelte 5.56.5 or later (was 5.40). Their components now use declaration tags (`{const … = $derived(…)}`) in place of the deprecated `{@const}`, and your build compiles them, so an older Svelte can't parse them.
- cdaa36f: The packages are built with `@sveltejs/package` 4, which puts runtime files in `dist/src/` and declarations in `dist/types/`. Imports don't change. If your Tailwind `@source` names a family's directory, add `src`: `@thomasfosterau/components/dist/fields` becomes `@thomasfosterau/components/dist/src/fields`. An `@source` on the whole `dist/` still works.

### Patch Changes

- d62c0f2: Spell out the one-letter parameter names in the declarations and doc comments, so an editor shows what each argument is. Behaviour is unchanged.

## 0.16.0

### Patch Changes

- 953db93: Adapt to the `thomasfosterau` group's six updates (`alchemy-github` 0.3.2, `effect-document` 0.6.0, `effect-forms`/`effect-forms-svelte` 0.9.0, `effect-parse` 0.10.0, `effect-richtext` 0.12.0), and widen the matching peer ranges. `EntityForm` and its suite and story import `defineEntityForm` and the form types from `@thomasfosterau/effect-forms-svelte/EntityForm`, and `FormStore` from `…/FormStore`, where 0.9 moved them off the root export. The import mapper reads `Format.reader`/`writer` and CSV reader options as the `Option`s effect-document 0.6 makes them, and takes a formula cell's typed, optional result.

## 0.15.0

No changes in this release.

## 0.14.2

### Patch Changes

- fd30e9e: `/richtext` works with `@thomasfosterau/effect-richtext` 0.9 as well as 0.3. `chartNodeViewFactory()`'s type no longer names the `getPos` argument, which it never used and whose result changed.

## 0.14.1

### Patch Changes

- c21da94: A temporal value or scale domain with a time but no offset, such as `2026-01-02T09:00`, is read as UTC. It was read in the machine's own time zone, so the same chart could differ between a server and a browser. Values with an offset, dates alone and epoch milliseconds are unchanged.

## 0.14.0

### Minor Changes

- cb0d676: `NetworkGraph` lets the page scroll past it. The wheel zooms only with Ctrl or ⌘ held, one finger scrolls the page, and two fingers pan and zoom the graph; a plain wheel turn or one-finger move shows a short hint (`zoomHintLabel`, `zoomHintMacLabel`, `panHintLabel`). Set `cooperativeGestures={false}` for the old behaviour, where the graph takes every wheel turn and touch.

  A node or edge kind missing from `kindColours` now draws in `--color-base-content` instead of `--color-neutral`, which nearly matched the background of daisyUI's dark theme.

### Patch Changes

- d90a6b7: `Chart` draws its title, axes and labels in the page's text colour, so they can be read in a dark theme, and lays its labels out correctly on a right-to-left page.

  In forced-colours mode (Windows High Contrast), menus, tooltips and drawers have an edge, `Slider` shows its track and range, pressed toggles and the current `Pagination` page have a wider border, and the highlighted row of `CommandPalette`, `Combobox`, `MultiSelect`, `Autocomplete` and `TagsInput` is outlined.

- 99bb99f: `encodeSpec` now throws a `SpecValidationError` carrying the schema's issue text when a document doesn't satisfy the spec, as `parseSpec` does. Before, it threw Effect's own schema error.

## 0.13.2

### Patch Changes

- 21c8442: Run axe across every Storybook story in CI in both light and dark themes. Fix the surfaced keyboard scrolling, ARIA and list semantics, landmark names, text contrast, and duplicate chart-table column keys.

## 0.13.1

No changes in this release.

## 0.13.0

### Minor Changes

- df12a1e: Add `seriesSpec` for migrating `ChartSeries[]` and `ChartKind` to a portable spec, and bring the theme palette, legends, direct labels, zero baseline and revealable data table to `@thomasfosterau/charts/svelte`.

  Deprecate `@thomasfosterau/components/charts` in 0.13.0. It will be removed in **0.14.0**, one minor release later; migrate with `seriesSpec` and `Chart` from `@thomasfosterau/charts/svelte` before upgrading to 0.14.0.

- 20e34ae: Add `NetworkGraph` to the Svelte entry: force-directed node-link layouts with pan, zoom, dragging, hop-limited local views, kind colour tokens, safe node links, and an accessible linked-list fallback.

### Patch Changes

- 84eb2bf: Add Svelte chart legends, keyboard-reachable data points, formatted tooltips, and datum selection.

## 0.12.0

### Minor Changes

- c3c5a8a: Chart spec 1.2: the `rule`, `rect` and `sector` marks, the `theta` channel with `sector.innerRadius` for donuts, an explicit `stack` (`zero`, `normalize`, `center`, `none`) on the measure channel, and layered documents (`layer` in place of `mark` and `encoding`, each layer with optional data of its own, over shared scales). `SPEC_VERSION` is now `'1.2'`; a newer `1.N` document degrades to 1.2, keeping the layers whose marks it knows.

  `parseSpec`, `validateSpec`, `encodeSpec`, `computeContext`, `resolveChart` and the Svelte `Chart` now take a `ChartDocument` (a `ChartSpec` or a `LayerSpec`); narrow with `isLayerSpec`. `ChartContext.layers` holds one geometry per layer, `resolveChart`'s `tables` one data table per layer (captioned `Layer i of n`; the Svelte `layerLabel` prop names it), a stacked bar's table adds a total column and a sector's a percentage column (`totalHeader`, `percentHeader`). A quantitative `color` channel now draws a sequential colour ramp instead of a single colour. `emitVegaLite` emits `rule`, `rect`, `arc` and top-level `layer` specs.

  Releases before this one reject a layered document, whatever its `specVersion`, because it has no top-level `mark`.

- 063326b: A `bar` or `area` with a `color` channel now stacks the rows that share a position, from zero and in colour-domain order, with negative values below the baseline, as Vega-Lite and Swift Charts already draw the same spec. Existing coloured bar and area charts render stacked instead of overlapping, and their measure axis grows to the tallest stack. Stacked area points carry their lower edge as `SeriesPoint.y0`.

### Patch Changes

- 30864c3: Focus and selection survive forced-colours mode (Windows High Contrast): focus targets use `outline-hidden` instead of `outline-none`, so date segments, splitter handles and the toaster keep a focus outline; colour swatches and chart marks keep their colours with a system-colour edge; the checked swatch and choice card get a `Highlight` border.

## 0.11.1

### Patch Changes

- 4835365: Components no longer drop a caller's `on*` handler when they set their own for the same event: `CopyButton`, `Switch`, `FileInput`, `SearchInput`, `HotkeyInput`, `Dropzone`, `VectorCanvas`, `NavigationStack`, `ConsentSettings`, `AngleSlider`, `SplitterHandle`, `Rating`, `FormField`, `Button`, `IconButton`, `Menubar`, `EditableGrid`, `SwipeActions`, `ColorSwatchGroup`, `Listbox`, `TransferList`, `NavigationMenu`, `FabMenu` and `Truncate` now run the caller's handler first, then their own. Calling `preventDefault()` in `CopyButton`'s `onclick` skips the copy, in `SearchInput`'s `onkeydown` skips `onSubmit` on Enter, in `HotkeyInput`'s `onkeydown` keeps the key from being recorded, and in `ConsentSettings`' `onsubmit` keeps the draft unsaved.

  `KanbanBoard`, `SortableList`, `DashboardGrid`, `TagsInput`, `Dropzone`, `EditableGrid` and `CopyButton` now announce the same message twice in a row twice (a second refusal against a full column, a second copy within `resetAfter`), through one shared live region (`aria-live="polite"`, `aria-atomic="true"`).

  charts: the `/richtext` interpreter's `renderContextToSvg` names its `role="img"` root with `aria-label`, from `title` or else the new `label` option (default `'Chart data'`), and the Svelte `Chart` now falls back to `tableLabel` when the spec has no title, so neither emits an unnamed image and both name a chart alike.

## 0.11.0

No changes in this release.

## 0.10.1

No changes in this release.

## 0.10.0

No changes in this release.

## 0.3.0

### Minor Changes

- fe92add: Breaking: the ProseMirror interpreter now targets [effect-richtext](https://github.com/thomasfosterau/effect-richtext), and moves from `@thomasfosterau/charts/prosemirror` to `@thomasfosterau/charts/richtext`. Its optional peers `prosemirror-model` and `prosemirror-view` are replaced by `@thomasfosterau/effect-richtext` (`^0.3.0`). The exports and their behaviour are unchanged: build the schema with `DocSchema` from `@thomasfosterau/effect-richtext/Model` and pass `chartNodeViewFactory()` in `EditorView.make`'s `nodeViews`. `createChartNodeSpec` now returns a `ChartNodeSpec`, which declares the `spec` attr, so a typed schema knows chart nodes have `attrs.spec`.

## 0.2.1

### Patch Changes

- f335320: Drop the references to the Swift `ChartSpecKit` package from the README and doc comments: it is removed from the repository for now. The Swift column of the capability matrix now describes a planned interpreter.
- f335320: Tidy doc comments: drop issue references and update guide links to their new locations.

## 0.2.0

### Minor Changes

- b127260: **Breaking (0.x minor): a categorical `y` now runs top-down.** In the core, and so in the Svelte and ProseMirror interpreters, a `nominal` or `ordinal` `y` puts its first category at the top band or point. Before this release it was at the bottom. This matches what Vega-Lite and ChartSpecKit already drew, so one spec now reads the same in every interpreter. A continuous `y` (`quantitative`, `temporal`) is unchanged and still runs bottom-up.

  **Migration.** A chart that relied on the old order (the first category at the bottom) can restore it by reversing its categories in `scales.y.domain`. That also flips it in Vega-Lite and Swift, so the interpreters stay in agreement. A chart that passed a reversed `scales.y.domain` to work around the old order can drop it.

  New: `ganttSpec(rows, { task, start, end, group?, title?, time? })`, a pure builder for a spec 1.1 range-bar Gantt. It sorts the rows by start, so the earliest task is the top row in every interpreter.

- 691db3c: Degrade newer `1.N` specs, and render every chart's data as a table.

  - `parseSpec` / `validateSpec` read a `specVersion` of `'1.N'` above `'1.1'` as `'1.1'`, ignoring keys they do not know and reporting them (with the declared version) as the result's `degradation`. An unknown mark fails validation with `unsupported` (the spec's known fields), and `parseSpec` throws the new `UnsupportedMarkError`, a `SpecValidationError`. `'1'` and `'1.1'` stay strict, other majors are rejected, and the JSON Schema is unchanged. `SpecValidationError#name` is now typed `string`.
  - `/core`: `buildDataTable` turns a spec and its rows into a text table (a range as "start to end", a tree's nodes with their parents). `resolveChart` returns it as `table`, passes `degradation` through, and resolves an unknown mark to a new `'unsupported'` kind; code that treats every non-`'error'` result as `'ready'` must handle it.
  - `/svelte` `Chart` renders the table visually hidden beside the SVG, and visible for an unsupported mark (new `tableLabel`, `rangeSeparator` and `unsupportedMessage` props). `/prosemirror` adds `renderDataTable` and does the same in the NodeView; `parseDOM` does not take a newer `1.N` spec. `/vega` throws `'unsupported-mark'` for any mark it does not know.

### Patch Changes

- 68e2369: Ship `CHANGELOG.md` in the published tarball, so the release notes can be read from `node_modules`.
- 7739ecc: Doc comments: the exports now carry the defaults, throws, scale rules, geometry details and markup the README's API reference used to hold (`computeContext`, `resolvePositionalScale`, the geometry builders, `buildDataTable`, `ganttSpec`, `emitVegaLite`, `createChartNodeSpec`, `ChartNodeView`, the Svelte `Chart` and more). The README is short; the spec and capability matrix are guides under `docs/`.

## 0.1.0

### Minor Changes

- 20a2dcd: First release of `@thomasfosterau/charts`, merged in from the former `thomasfosterau/charts` repo, whose unpublished `chart-spec`, `chart-core`, `chart-prosemirror` and `chart-vega` packages become entries of this one:

  - `@thomasfosterau/charts` (was `chart-spec`): the portable, renderer-agnostic chart spec — plain TypeScript types, `parseSpec` / `validateSpec` / `encodeSpec`, data guards. Effect Schema does the parsing internally and never appears in a published type.
  - `@thomasfosterau/charts/schema.json`: the emitted JSON Schema (draft 2020-12), the cross-language contract. Every object now declares `additionalProperties: false`, matching what `parseSpec` already rejected.
  - `@thomasfosterau/charts/core` (was `chart-core`): `computeContext(spec, box, data)` → scales, layout, geometry and ticks; no DOM.
  - `@thomasfosterau/charts/prosemirror` (was `chart-prosemirror`): the chart node spec and edit-time NodeView. `prosemirror-model` / `prosemirror-view` are optional peers.
  - `@thomasfosterau/charts/vega` (was `chart-vega`): `emitVegaLite(spec)`, validated against the real Vega-Lite compiler.

- 66fd7ad: Spec 1.1: add the `x2` / `y2` range channels. With `mark: "bar"`, each bar spans its start to its end, which is the basis of Gantt and timeline charts.

  - `SPEC_VERSION` is now `'1.1'`, and `'1'` specs stay valid. `parseSpec` rejects a range channel in a `'1'` spec, on a non-bar mark, or with a type that doesn't match its start channel.
  - The core draws horizontal and vertical range bars, normalising an end before its start.
  - The Vega-Lite emitter maps `x2` / `y2` straight across, and ChartSpecKit decodes and renders them with `BarMark(xStart:xEnd:y:)`.
  - The JSON Schema is regenerated, and the README records the minor-version rule.

- fd83f08: Add `@thomasfosterau/charts/svelte`, a Svelte 5 interpreter of the portable chart spec: a `Chart` component that renders SVG, under `svelte/server` and on the client. It spreads native SVG attributes onto the `<svg>` (a caller's `aria-label` replaces the title-derived name) and takes a `fallback` snippet that receives the error message. It ships as `.svelte` source; `svelte` (^5.40.0) is a new optional peer.

  `@thomasfosterau/charts/core` gains `resolveChart(spec, box, data?, options?)` and its `ResolvedChart` result: validation plus `computeContext`, with every failure returned as a message instead of thrown. The Svelte `Chart` component is built on it.

- 66fd7ad: Add the `tree` mark (spec 1.1): `encoding.id`, `encoding.parent` and `encoding.label`, and `tree` options (`orientation`, `linkStyle`). The core lays a tree out tidily (`buildTreeGeometry`) and reports bad rows by number; the Svelte and ProseMirror interpreters draw it with a visually hidden nested-list text alternative beside the SVG (`renderTreeOutline`, `VISUALLY_HIDDEN_STYLE`, `outlineText`). `emitVegaLite` throws `VegaLiteEmitError` with the new `reason` `'unsupported-mark'` for a tree. ChartSpecKit decodes the mark and draws it with `TreeLayout` on a SwiftUI canvas.

### Patch Changes

- bbabaef: Doc comments name the package's own entries (`/core`) instead of the former `chart-core` package, and say what `computeDimensions` and `PositionalScale` actually do. The README gains an Install section with the optional peers per entry and a full API reference for every entry point, and its capability matrix's `zero` and `config.title` notes match the TypeScript core.
- 9235229: Depend on `effect ^4.0.0` instead of the exact `4.1.2`, per the peer-range policy (raised only when a dependency requires it). The range widens: an app's own Effect 4 copy now satisfies it instead of a second copy installing beside it. The suite passes at `effect` 4.0.0.
- c95bf52: Optional properties of the TypeScript-API types now accept an explicit `undefined`, so a wrapper can forward its own optional props under `exactOptionalPropertyTypes`: `ComputeContextOptions.margins`, `ChartScales` / `ChartTicks`, the ProseMirror `ChartNodeViewOptions` / `ChartNodeSpecOptions`, `EmitVegaLiteOptions` and the line geometry's `pathOf`. Passing `undefined` behaves exactly like omitting the property. The chart spec and Vega-Lite document types keep key-optional members, matching the JSON Schema.
- 6f21c90: Dependency updates: `@thomasfosterau/charts` now depends on `effect` 4.1.2 (was 4.1.0), and `@thomasfosterau/components` on `@lucide/svelte` ^1.69.0 (was ^1.65.0).
- d729e10: Drop the redundant `| undefined` the type-aware lint flagged on optional parameters and on `StaticMapRequest.overlay` (`unknown` already includes it), and quote the package names that opened the `@thomasfosterau/charts` entry modules' doc comments, which a JSDoc reader took for tags. The declared types are unchanged.
