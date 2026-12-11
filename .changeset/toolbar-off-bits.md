---
'@thomasfosterau/components': minor
---

`ToggleButton`, `ToggleGroup` and the `Toolbar` family no longer use bits-ui. `ToggleButton` is a native `<button aria-pressed>`; `ToggleGroup`, `Toolbar` and `ToolbarToggleGroup` share one roving-focus implementation, which mirrors the arrow keys in RTL. Roles, names, states and keys are unchanged, except:

- New `ToolbarInput`: a text field in a toolbar's arrow-key order, which keeps ← / → for its caret until the caret reaches the end they point to.
- New `disabled` on `Toolbar`. A disabled `ToolbarToggleGroup` item, group or toolbar now stays in the arrow-key order as `aria-disabled` rather than being skipped.
- The toolbar takes its arrow keys before its controls do, so a menu trigger in a vertical toolbar leaves ↑ / ↓ to the toolbar.
- Before script runs, every toolbar and toggle-group item is its own Tab stop.
