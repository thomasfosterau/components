---
'@thomasfosterau/components': minor
---

`Dialog` and `Drawer` take `onCloseRequest(reason)`, called before Escape, a press outside or the close button closes them; return `false` to keep them open. `CloseReason` and `CloseRequest` are exported. An Escape that ends IME composition no longer closes a dialog.
