---
'@thomasfosterau/components': patch
---

`Tabs` panels mode (and its `scrollButtons` scroller) no longer uses bits-ui. It is a hand-rolled APG tab widget on the same roving-focus implementation as `Toolbar` and `ToggleGroup`. Roles, names, states and keys are unchanged, except that the arrow keys now mirror under RTL, and before script runs every tab is its own Tab stop.
