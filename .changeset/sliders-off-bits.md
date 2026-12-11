---
'@thomasfosterau/components': patch
---

`Slider`, `ColorPicker`'s hue and opacity strips and `ImageCompare` no longer use bits-ui; they share one internal slider engine. Roles, names, values and keys are unchanged (arrows, Shift+arrow, Page Up / Page Down, Home / End, ← / → mirrored in RTL), as are thumb collisions and `minStepsBetweenValues`. A press anywhere on the track picks up the nearest thumb and drags it; in `swap` mode a dragged thumb that crosses its neighbour hands focus over. `Slider`'s ticks and fill are positioned with inline styles.
