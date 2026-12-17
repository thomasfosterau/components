---
'@thomasfosterau/charts': minor
---

Chart spec 1.2: the `rule`, `rect` and `sector` marks, the `theta` channel with `sector.innerRadius` for donuts, an explicit `stack` (`zero`, `normalize`, `center`, `none`) on the measure channel, and layered documents (`layer` in place of `mark` and `encoding`, each layer with optional data of its own, over shared scales). `SPEC_VERSION` is now `'1.2'`; a newer `1.N` document degrades to 1.2, keeping the layers whose marks it knows.

`parseSpec`, `validateSpec`, `encodeSpec`, `computeContext`, `resolveChart` and the Svelte `Chart` now take a `ChartDocument` (a `ChartSpec` or a `LayerSpec`); narrow with `isLayerSpec`. `ChartContext.layers` holds one geometry per layer, `resolveChart`'s `tables` one data table per layer (captioned `Layer i of n`; the Svelte `layerLabel` prop names it), a stacked bar's table adds a total column and a sector's a percentage column (`totalHeader`, `percentHeader`). A quantitative `color` channel now draws a sequential colour ramp instead of a single colour. `emitVegaLite` emits `rule`, `rect`, `arc` and top-level `layer` specs.

Releases before this one reject a layered document, whatever its `specVersion`, because it has no top-level `mark`.
