---
'@thomasfosterau/components': patch
---

`Carousel` reads `prefers-reduced-motion` through `MediaQuery` instead of an effect. Turning reduced motion on while a carousel rotates now stops it.
