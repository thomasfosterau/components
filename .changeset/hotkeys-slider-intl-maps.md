---
'@thomasfosterau/components': minor
'@thomasfosterau/components-mapbox': minor
---

Hotkeys: a chord recorded by `HotkeyInput` now fires on the same key press. The matcher reads a letter or digit from the physical key when Alt or Shift composes another character, as the recorder does, so `alt+k` fires on Option+K on a Mac and `$mod+shift+1` on Ctrl+Shift+1. Shift is now part of a letter, digit or named-key chord: `$mod+k` no longer fires on Ctrl/⌘+Shift+K, so it can't shadow `$mod+shift+k`. If you relied on `$mod+k` also catching the Shift variant, register `$mod+shift+k` as well. A punctuation chord such as `$mod+?` still matches with Shift held, since the character carries it. With a modifier held on a non-Latin-letter key, `HotkeyInput` records the layout's Latin letter where there is one (`$mod+a` on an AZERTY keyboard's A key) and the physical key otherwise.

`Slider`: `snap` keeps a step or minimum written in exponent form (`1e-7`) on its grid instead of rounding every value to an integer.

Formatting components (`DateTime`, `NumberFormat`, `RelativeTime`, `StatTile`, `ProgressBar`, `Pagination` and the rest) share one `Intl` formatter per locale and options instead of building their own, which cuts the cost of a list of them on the server and at hydration.

The `@thomasfosterau/effect-forms-svelte` optional peer now admits `^0.6.0` and `^0.7.0` as well as `^0.4.2`. The getting-started guide shows how to point Tailwind's `@source` at only the families an app uses.

Maps: `Map` keeps its static raster over the live map until the map has painted (or failed), rather than replacing it with an empty box on mount. While it covers the live map, the raster is hidden from assistive tech. `DynamicMap` loads Mapbox GL and its stylesheet in parallel and takes an `onsettle` callback, called when the map first paints or fails. `StaticMap` lets a caller override `loading` and `decoding`, and `Map` takes `eager` for a map above the fold.
