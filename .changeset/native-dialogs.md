---
'@thomasfosterau/components': minor
---

`Dialog`, `ConfirmDialog`, `PromptDialog`, `Drawer`, `BottomSheet`, `LeaveGuardDialog`, `Lightbox` and `CommandPalette` are now native `<dialog>` elements in the browser's top layer. Nothing on the page can cover them, whatever its `z-index`, and while a modal one is open the page behind is inert.

What changes for an app:

- Something your app portals to `<body>` can't be used while a modal dialog is open. Render it inside the dialog. This library's popups, bits-ui's and `Toaster`'s toasts go there by themselves.
- A long `Dialog` scrolls its body, so its title and its buttons stay in view.
- The backdrop is `::backdrop`, not an element: restyle it with `backdrop:` classes.
- A `Dialog`'s or `Drawer`'s `trigger` must be a button or a link, something a click activates.
- A press outside closes a dialog when it ends rather than when it begins, and only if it also began outside. Selecting text and letting go outside no longer closes it.
- A `<form method="dialog">` inside a dialog closes it.

`DropdownMenu`, `ContextMenu`, `Menubar`, `SplitButton` and `MenuSub` still use bits-ui, for the keyboard and typeahead, but open in the top layer as well.

A `MenuGroup`'s heading sits above its items, as a `MenuRadioGroup`'s does, rather than beside them.
