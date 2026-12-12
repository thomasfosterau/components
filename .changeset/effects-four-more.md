---
'@thomasfosterau/components': patch
---

`SupportingPane` follows its breakpoint through Svelte's `MediaQuery`, and `BottomNav`, `Avatar` and auto-growing `Textarea` measure their elements in attachments, in place of `$effect`s. Behaviour is unchanged.
