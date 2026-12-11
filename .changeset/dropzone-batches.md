---
'@thomasfosterau/components': minor
---

`Dropzone` takes `accept` as a list as well as a string. An empty pick or drop now changes and reports nothing (it used to clear a single-file zone). A single-file zone given several files refuses them all as too many instead of keeping the first. A drop is refused inside a `<fieldset disabled>`.
