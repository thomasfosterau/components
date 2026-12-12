---
'@thomasfosterau/components': patch
---

Fewer `$effect`s: Toaster hears page visibility through `<svelte:document>`; ExpandableText, TagsInput, PasswordInput, FloatingPanel and Video wire their element through attachments; cleanup-only and run-once effects in LinkPreview, Dropzone, NavigationProgress, DashboardGrid, SortableList, ImageCropper and AudioPlayer move to `onMount`. No behaviour changes.
