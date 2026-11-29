---
'@thomasfosterau/components': patch
'@thomasfosterau/components-mapbox': patch
---

Fewer `$effect`s: client-only checks (`ShareButton`, `ThemeToggle`, `HotkeyBadge`, `HotkeyInput`, `ColorEditor`, mapbox `Map`) run in `onMount`, `CodeBlock` watches its overflow from an attachment, `CopyButton` clears its timer in `onDestroy`, and `JsonView`'s search status is a writable `$derived`. Behaviour is unchanged.
