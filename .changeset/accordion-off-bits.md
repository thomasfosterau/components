---
'@thomasfosterau/components': patch
---

`Accordion` and `Navbar`'s menu toggle no longer use bits-ui. Their roles, names, states and keys are unchanged. `--accordion-panel-height` and `--accordion-panel-width` now hold the panel's measured size in pixels (bits-ui's `--bits-accordion-content-*` variables are gone), a closing panel stays shown with `data-ending-style` until its transitions finish, and ↑ / ↓ / ← / → between headers follow `DirectionProvider`.
