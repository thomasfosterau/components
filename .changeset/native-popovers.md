---
'@thomasfosterau/components': minor
---

`Popover`, `Tooltip`, `LinkPreview`, `PopoverTip` and `Tour` are now native `popover` elements in the browser's top layer, placed with CSS anchor positioning rather than bits-ui's positioning. `/tips` is about a quarter of its size and `/hotkeys` 70%. Nothing on the page can cover them, whatever its `z-index`.

What changes for an app:

- Opening a `Popover` closes any other open one, unless it was opened from inside it.
- `Popover` has no `sticky` prop: the browser keeps the panel in view along its trigger's side.
- `Popover`'s `trigger` must be a button or a link, something a click activates.
- The panels leave the page as soon as they close, so an exit animation on `data-[state=closed]` no longer runs. `@starting-style` still animates them in.
- A tooltip has `role="tooltip"`.

`positioned` takes `alignOffset`, `avoidCollisions`, `collisionPadding`, `hideWhenDetached` and `line`, and works in browsers without CSS anchor positioning.
