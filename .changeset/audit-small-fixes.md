---
'@thomasfosterau/components': patch
'@thomasfosterau/components-mapbox': patch
---

`Combobox` and `TagsInput` show their pending state from the first keystroke, through the debounce, and clearing the query also clears a previous search error. Map style ids are URL-encoded in static map URLs and in the live map's style URL, and `DynamicMap` documents `accessToken`, `style` and `camera` as read once, at mount. `OverflowItemAttributes`' optional members accept `undefined`.
