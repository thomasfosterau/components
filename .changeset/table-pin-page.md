---
'@thomasfosterau/components': minor
---

`Table`'s `pinRows` takes `'page'`: the header (and `foot`) stick to the page, below a pinned `Navbar`, while the table still scrolls sideways. It uses single-axis scroll containers (`overflow: auto clip`), so it works where the browser supports them; elsewhere the header scrolls with the page.
