---
'@thomasfosterau/components': patch
'@thomasfosterau/charts': patch
---

Components no longer drop a caller's `on*` handler when they set their own for the same event: `CopyButton`, `Switch`, `FileInput`, `SearchInput`, `HotkeyInput`, `Dropzone`, `VectorCanvas`, `NavigationStack`, `ConsentSettings`, `AngleSlider`, `SplitterHandle`, `Rating`, `FormField`, `Button`, `IconButton`, `Menubar`, `EditableGrid`, `SwipeActions`, `ColorSwatchGroup`, `Listbox`, `TransferList`, `NavigationMenu`, `FabMenu` and `Truncate` now run the caller's handler first, then their own. Calling `preventDefault()` in `CopyButton`'s `onclick` skips the copy, in `SearchInput`'s `onkeydown` skips `onSubmit` on Enter, in `HotkeyInput`'s `onkeydown` keeps the key from being recorded, and in `ConsentSettings`' `onsubmit` keeps the draft unsaved.

`KanbanBoard`, `SortableList`, `DashboardGrid`, `TagsInput`, `Dropzone`, `EditableGrid` and `CopyButton` now announce the same message twice in a row twice (a second refusal against a full column, a second copy within `resetAfter`), through one shared live region (`aria-live="polite"`, `aria-atomic="true"`).

charts: the `/richtext` interpreter's `renderContextToSvg` names its `role="img"` root with `aria-label`, from `title` or else the new `label` option (default `'Chart data'`), and the Svelte `Chart` now falls back to `tableLabel` when the spec has no title, so neither emits an unnamed image and both name a chart alike.
