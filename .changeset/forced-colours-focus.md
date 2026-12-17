---
'@thomasfosterau/components': patch
'@thomasfosterau/charts': patch
---

Focus and selection survive forced-colours mode (Windows High Contrast): focus targets use `outline-hidden` instead of `outline-none`, so date segments, splitter handles and the toaster keep a focus outline; colour swatches and chart marks keep their colours with a system-colour edge; the checked swatch and choice card get a `Highlight` border.
