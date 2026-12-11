---
'@thomasfosterau/components': minor
---

`ToasterApi` gains `update(id, changes, durationMs?)` and `promise(work, { loading, success, error })`, a sticky loading toast that becomes the outcome. F6 moves focus into the `Toaster` region while it holds a toast, and back again; the region is now `role="region"`, so its `aria-label` names a landmark.
