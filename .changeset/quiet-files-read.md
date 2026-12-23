---
'@thomasfosterau/components-import': patch
---

`detectFile` and `readFile` read the file inside the step, so their `AbortSignal` also stops the read. A file the browser can't read now rejects with a `StepError` instead of the browser's own error.
