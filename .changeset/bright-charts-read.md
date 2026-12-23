---
'@thomasfosterau/charts': patch
'@thomasfosterau/components': patch
---

`Chart` draws its title, axes and labels in the page's text colour, so they can be read in a dark theme, and lays its labels out correctly on a right-to-left page.

In forced-colours mode (Windows High Contrast), menus, tooltips and drawers have an edge, `Slider` shows its track and range, pressed toggles and the current `Pagination` page have a wider border, and the highlighted row of `CommandPalette`, `Combobox`, `MultiSelect`, `Autocomplete` and `TagsInput` is outlined.
