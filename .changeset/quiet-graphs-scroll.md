---
'@thomasfosterau/charts': minor
---

`NetworkGraph` lets the page scroll past it. The wheel zooms only with Ctrl or ⌘ held, one finger scrolls the page, and two fingers pan and zoom the graph; a plain wheel turn or one-finger move shows a short hint (`zoomHintLabel`, `zoomHintMacLabel`, `panHintLabel`). Set `cooperativeGestures={false}` for the old behaviour, where the graph takes every wheel turn and touch.

A node or edge kind missing from `kindColours` now draws in `--color-base-content` instead of `--color-neutral`, which nearly matched the background of daisyUI's dark theme.
