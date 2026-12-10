---
'@thomasfosterau/components': minor
---

A disabled `ToolbarButton` now stays in the toolbar's arrow-key order as `aria-disabled` (its clicks cancelled), so a reader finds it and hears that it is unavailable. `focusableWhenDisabled={false}` restores the old behaviour.
