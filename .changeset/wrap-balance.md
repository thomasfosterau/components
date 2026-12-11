---
'@thomasfosterau/components': minor
---

Copy and wrapping rows wrap more evenly. `Alert`, `Card` bodies and `EmptyState` descriptions use `text-wrap: pretty`, so a paragraph doesn't end on a single word. `Heading` and the `EmptyState` title use `text-wrap: balance`. `ChipGroup` and `FilterBar` balance their rows with `flex-wrap: balance` where the browser supports it, so the last row isn't left with one item. `Cluster` takes a new `balance` prop that does the same. Browsers without these features wrap as before.
