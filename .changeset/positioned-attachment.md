---
'@thomasfosterau/components': minor
---

feat(components): `positioned`, an attachment that places a popup against an anchor with CSS anchor positioning

For popups bits-ui doesn't own. It flips, then shifts, hides while the anchor is out of view, and writes `--anchor-width`, `--anchor-height`, `data-side` and `data-anchor-hidden`. `positionArea`, `positionFallbacks` and `sideOf` are exported too.
