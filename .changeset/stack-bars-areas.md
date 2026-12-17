---
'@thomasfosterau/charts': minor
---

A `bar` or `area` with a `color` channel now stacks the rows that share a position, from zero and in colour-domain order, with negative values below the baseline, as Vega-Lite and Swift Charts already draw the same spec. Existing coloured bar and area charts render stacked instead of overlapping, and their measure axis grows to the tallest stack. Stacked area points carry their lower edge as `SeriesPoint.y0`.
