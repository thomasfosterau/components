---
'@thomasfosterau/components': patch
---

`Carousel` reads `prefers-reduced-motion` through `MediaQuery`, and follows the slide in view from an attachment, instead of effects. Turning reduced motion on while a carousel rotates now stops it.
