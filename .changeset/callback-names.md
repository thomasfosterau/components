---
'@thomasfosterau/components': minor
'@thomasfosterau/components-mapbox': minor
---

Breaking: callback props follow one naming rule. Lower case is kept for real DOM events; component callbacks are camelCase. Rename at call sites:

- `Switch`: `onChange` → `onCheckedRequest` (it still returns the accepted value)
- `HotkeyInput`: `onchange` → `onValueChange`
- `SearchInput`: `onInput` → `onQueryChange` (the native `oninput` is unchanged)
- `VectorCanvas`: `onfocuschange` → `onFocusChange`, `onviewportchange` → `onViewportChange`, `oninteract` → `onInteract`
- `MapEditor`: `onchange` → `onDocChange`, `onviewportchange` → `onViewportChange`
- `DynamicMap`: `onsettle` → `onSettle`
