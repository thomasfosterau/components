# @thomasfosterau/components

## 0.19.0

### Minor Changes

- 9d31a56: `EntityForm` needs `@thomasfosterau/effect-forms-svelte` 0.13 or later, and can do more with it:

  - It renders `defineForm` definitions, as well as `defineEntityForm`'s.
  - A select takes its options when the form renders, from its entry or from `fieldProps[key].options`.
  - A select that isn't `required` can be set back to blank. Mark one `required: true` if its field must have a value.
  - With the form library's `enhanceForm(form, { keep })`, a submission kept on the device shows `keptLabel` above the buttons, or your `status` snippet. A create form then starts afresh under a new client id, and an update form keeps what was typed.
  - `repeatable` starts a create form afresh after the server accepts a submission.
  - `hiddenValues` sets hidden entries after the form is on the page.
  - Two forms on one page no longer share control ids. Ids now start with a prefix unique to the form, where they started with `entity-form`: pass `idPrefix="entity-form"` to keep the old ones. A widget is given its control's `id`, before its own props.

  Hidden entries no longer count as unsaved changes.

## 0.18.0

### Minor Changes

- d5d4a6a: `EntityForm` (`@thomasfosterau/components/entity-form`) draws what effect-forms 0.12 definitions can say: a `hint` under a field, `f.hidden` fields, `number` and `datetime-local` inputs, and each field's `minlength`, `maxlength`, `min`, `max` and `step`. The optional peer `@thomasfosterau/effect-forms-svelte` must now be `^0.12.0`. Upgrade it if you use this entry.

## 0.17.0

### Minor Changes

- 6b60880: `EntityForm` (`@thomasfosterau/components/entity-form`) builds its store with effect-forms' `createForm`, so it no longer depends on the store's internal state shape. The optional peer `@thomasfosterau/effect-forms-svelte` must now be `^0.11.0`, the first release that types a definition's `createInput` and `updateInput` as form schemas. Upgrade it if you use this entry.
- 6f839ee: `EntityForm` (`@thomasfosterau/components/entity-form`) takes `formState`, what a failed action handed back (effect-forms' `formStateOf(form)`). A form submitted without JavaScript now renders the posted values and their errors, where it used to come back with neither.
- 6f839ee: `TextInput` with `type="number"` keeps `value` the string that was typed. It used to turn into a number (or `null` when emptied) on the first edit, although it is typed as a string. `DateInput` takes `type="datetime-local"` for a date with a time of day.
- 03cb5b4: **Breaking:** the packages need Svelte 5.56.5 or later (was 5.40). Their components now use declaration tags (`{const … = $derived(…)}`) in place of the deprecated `{@const}`, and your build compiles them, so an older Svelte can't parse them.
- cdaa36f: The packages are built with `@sveltejs/package` 4, which puts runtime files in `dist/src/` and declarations in `dist/types/`. Imports don't change. If your Tailwind `@source` names a family's directory, add `src`: `@thomasfosterau/components/dist/fields` becomes `@thomasfosterau/components/dist/src/fields`. An `@source` on the whole `dist/` still works.

### Patch Changes

- 6b60880: Accept `@thomasfosterau/effect-ext` 0.17 (`/maps` and `/dates`) as a peer.
- d62c0f2: Spell out the one-letter parameter names in the declarations and doc comments, so an editor shows what each argument is. Behaviour is unchanged.

## 0.16.0

### Minor Changes

- cc168e8: `Viewport` gains an optional `scaleX`: an extra horizontal scale for the view, applied in `screenToCanvas`, `canvasToScreen`, `zoomAbout` and the canvas transform, while pan keeps working in screen pixels. `maps/geojson.ts` adds `viewScaleX(frame)`, the cosine of the frame origin's latitude, so a plan drawn in a geo frame renders with the right proportions away from the equator (a square bed at Melbourne's latitude was ~27% too wide) without touching the stored data — `canvasFromGeo`/`geoFromCanvas` are unchanged, so boundaries still round-trip exactly, and hit tests stay exact because pointers convert through the same scale.

### Patch Changes

- 953db93: Adapt to the `thomasfosterau` group's six updates (`alchemy-github` 0.3.2, `effect-document` 0.6.0, `effect-forms`/`effect-forms-svelte` 0.9.0, `effect-parse` 0.10.0, `effect-richtext` 0.12.0), and widen the matching peer ranges. `EntityForm` and its suite and story import `defineEntityForm` and the form types from `@thomasfosterau/effect-forms-svelte/EntityForm`, and `FormStore` from `…/FormStore`, where 0.9 moved them off the root export. The import mapper reads `Format.reader`/`writer` and CSV reader options as the `Option`s effect-document 0.6 makes them, and takes a formula cell's typed, optional result.

## 0.15.0

### Minor Changes

- 5b4270b: `/maps` checks GeoJSON with the schemas of `@thomasfosterau/effect-ext`, so it now needs `effect` (`^4.2.0`) and `@thomasfosterau/effect-ext` (`^0.16.0`). They are optional peers of `@thomasfosterau/components`, whose other entries don't need `effect-ext`, and required peers of the map engine packages. The public types are unchanged and hold no Effect type.

  `geometryShapes()` also reports `NaN`, infinite and single-number positions as `malformed` wherever they are in the geometry, a hole included, and reads a `Multi…` geometry with no members as nothing to edit instead of as `malformed`.

## 0.14.2

### Patch Changes

- 007d2a9: fix: `Pagination` and `FilterBar` mark the current item in the primary colour, so it stands out in the dark theme, and `Popover` puts its close button at the end edge in right-to-left pages

## 0.14.1

### Patch Changes

- 7d1d657: NavigationMenu: Tab from a panel's last link goes on to the next section in Firefox too, instead of back to the panel's first link.

## 0.14.0

### Minor Changes

- 181bae5: Add `MockupBrowser`, `MockupPhone` and `MockupWindow`, decorative device frames on daisyUI's `mockup-*` classes. The browser's address bar is display-only text, never an input, and the phone's frame follows the theme.
- 16e445f: `Dialog`, `ConfirmDialog`, `PromptDialog`, `Drawer`, `BottomSheet`, `LeaveGuardDialog`, `Lightbox` and `CommandPalette` are now native `<dialog>` elements in the browser's top layer. Nothing on the page can cover them, whatever its `z-index`, and while a modal one is open the page behind is inert.

  What changes for an app:

  - Something your app portals to `<body>` can't be used while a modal dialog is open. Render it inside the dialog. This library's popups, bits-ui's and `Toaster`'s toasts go there by themselves.
  - A long `Dialog` scrolls its body, so its title and its buttons stay in view.
  - The backdrop is `::backdrop`, not an element: restyle it with `backdrop:` classes.
  - A `Dialog`'s or `Drawer`'s `trigger` must be a button or a link, something a click activates.
  - A press outside closes a dialog when it ends rather than when it begins, and only if it also began outside. Selecting text and letting go outside no longer closes it.
  - A `<form method="dialog">` inside a dialog closes it.

  `DropdownMenu`, `ContextMenu`, `Menubar`, `SplitButton` and `MenuSub` still use bits-ui, for the keyboard and typeahead, but open in the top layer as well.

  A `MenuGroup`'s heading sits above its items, as a `MenuRadioGroup`'s does, rather than beside them.

- f62d75e: `Popover`, `Tooltip`, `LinkPreview`, `PopoverTip` and `Tour` are now native `popover` elements in the browser's top layer, placed with CSS anchor positioning rather than bits-ui's positioning. `/tips` is about a quarter of its size and `/hotkeys` 70%. Nothing on the page can cover them, whatever its `z-index`.

  What changes for an app:

  - Opening a `Popover` closes any other open one, unless it was opened from inside it.
  - `Popover` has no `sticky` prop: the browser keeps the panel in view along its trigger's side.
  - `Popover`'s `trigger` must be a button or a link, something a click activates.
  - The panels leave the page as soon as they close, so an exit animation on `data-[state=closed]` no longer runs. `@starting-style` still animates them in.
  - A tooltip has `role="tooltip"`.

  `positioned` takes `alignOffset`, `avoidCollisions`, `collisionPadding`, `hideWhenDetached` and `line`, and works in browsers without CSS anchor positioning.

- f04fd56: `/maps` adds `UpgradingMap`, which shows a picture of a map first and swaps in the live one on hydration, in view, or when the reader asks. It takes both halves as snippets, for engine packages to build a `Map` on. `components-mapbox`'s `Map` now uses it, with no change to its props or behaviour.
- 522e6a5: Add `PanelWorkspace`: an area for several `FloatingPanel`s with a Window menu (focus a panel, minimise, tile, cascade, close all) and a tray of minimised panels. A `FloatingPanel` inside one stays inside its area without a `boundary`.
- ef16081: Add `PopoutWindow`: content that moves into an always-on-top Document Picture-in-Picture window (or a popup) and back, keeping its state and contexts. Popovers, tooltips and focus scopes now work in the document they're rendered in, not only the main one.
- ab456d2: Add `Watermark`, a faint, repeated text or image mark behind or over its content that also prints. The status it shows is visually hidden text too, so screen readers hear it.

### Patch Changes

- d90a6b7: `Chart` draws its title, axes and labels in the page's text colour, so they can be read in a dark theme, and lays its labels out correctly on a right-to-left page.

  In forced-colours mode (Windows High Contrast), menus, tooltips and drawers have an edge, `Slider` shows its track and range, pressed toggles and the current `Pagination` page have a wider border, and the highlighted row of `CommandPalette`, `Combobox`, `MultiSelect`, `Autocomplete` and `TagsInput` is outlined.

- f04fd56: `DynamicMap`'s arrow keys move the view in their own direction again. Since the engine contract arrived they moved it the opposite way.
- d49938d: `FabMenu` takes focus when its button is pressed in Safari, which doesn't focus a pressed button itself. Escape and moving focus away now close it there after a click, as they do in other browsers.

## 0.13.2

### Patch Changes

- 21c8442: Run axe across every Storybook story in CI in both light and dark themes. Fix the surfaced keyboard scrolling, ARIA and list semantics, landmark names, text contrast, and duplicate chart-table column keys.

## 0.13.1

### Patch Changes

- 75846c7: Widen the optional `@thomasfosterau/effect-forms-svelte` peer range to include 0.8.x, update its test dependency to 0.8.1, and add Node SSR import and render coverage for every public component export.

## 0.13.0

### Minor Changes

- 9db40f1: Add an engine-neutral `/maps` entry with an explicit `MapEngine` prop, neutral URL styles, keyboard and accessibility behavior, plan editing, and the GeoJSON seam. Add `/testing` with a map-engine double and shared contract suite. Implement the contract in `@thomasfosterau/components-mapbox` while preserving its existing components, exports, access-token prop, and Mapbox style form.
- df12a1e: Add `seriesSpec` for migrating `ChartSeries[]` and `ChartKind` to a portable spec, and bring the theme palette, legends, direct labels, zero baseline and revealable data table to `@thomasfosterau/charts/svelte`.

  Deprecate `@thomasfosterau/components/charts` in 0.13.0. It will be removed in **0.14.0**, one minor release later; migrate with `seriesSpec` and `Chart` from `@thomasfosterau/charts/svelte` before upgrading to 0.14.0.

- 8b84b74: Add a `Meter` rendering snippet that receives the unrounded percentage while preserving the native meter's accessible semantics.

### Patch Changes

- 1b350d8: Parse decimal digits produced by the locale's numbering system, so `parseNumber` reads localized output such as `ar-EG` back into a number.

## 0.12.0

### Minor Changes

- b3ddbdb: Breaking: callback props follow one naming rule. Lower case is kept for real DOM events; component callbacks are camelCase. Rename at call sites:

  - `Switch`: `onChange` → `onCheckedRequest` (it still returns the accepted value)
  - `HotkeyInput`: `onchange` → `onValueChange`
  - `SearchInput`: `onInput` → `onQueryChange` (the native `oninput` is unchanged)
  - `VectorCanvas`: `onfocuschange` → `onFocusChange`, `onviewportchange` → `onViewportChange`, `oninteract` → `onInteract`
  - `MapEditor`: `onchange` → `onDocChange`, `onviewportchange` → `onViewportChange`
  - `DynamicMap`: `onsettle` → `onSettle`

- 08f1d76: Add `LinkCard`: a block preview card for a link on its own line (site name, title, description, image, favicon), from metadata the app has already fetched. The whole card is one link named by its title, the image is lazy in a fixed-ratio box, and it has `large` and `compact` variants.
- 0567637: `TabOverview` and `TabCard`: a Safari-style overview of an app's open tabs, a grid of cards the current page zooms out into and back out of (a view transition, or a fade without one), with two-dimensional arrow keys, Delete and swipe to close, a New tab card and Close all. `withTabZoom`, `canZoom`, `TAB_ZOOM_NAME` and the `AppTabCard` type come with them.
- 492019a: `TabSwitcherBar`: a bottom toolbar for an app's own tabs. A sideways swipe on the title strip, or the previous and next buttons, moves to the neighbouring tab with a sliding view transition (`withTabSlide`); the count button opens the overview, and a long press, right click or ↓ opens New tab and Close tab. Under a `HotkeyProvider` it registers `g t` / `g T`, `t o`, `t n` and `t x`, which `shortcuts` rebinds or turns off.
- d11c7e7: `Tabs` gains `indicator`, a sliding underline (`border`) or pill (`box`) placed by the `--active-tab-*` properties it measures onto the strip, and puts `data-activation-direction` on every part of a panels strip for directional transitions. A disabled tab is now `aria-disabled` rather than `disabled`: the arrow keys reach it, so a screen reader finds it, but it is never selected. `ActivationDirection` is exported from the layout types.

### Patch Changes

- 99b80bd: `Combobox` and `TagsInput` show their pending state from the first keystroke, through the debounce, and clearing the query also clears a previous search error. Map style ids are URL-encoded in static map URLs and in the live map's style URL, and `DynamicMap` documents `accessToken`, `style` and `camera` as read once, at mount. `OverflowItemAttributes`' optional members accept `undefined`.
- d266baf: `DataGrid` filters and sorts faster: each row's text is lower-cased once per change to the rows, not on every keystroke; sorting reads each row's value once and compares with one `Intl.Collator`, rather than `localeCompare` per comparison, which is slow with a list of locales. The order is unchanged.
- 30864c3: Focus and selection survive forced-colours mode (Windows High Contrast): focus targets use `outline-hidden` instead of `outline-none`, so date segments, splitter handles and the toaster keep a focus outline; colour swatches and chart marks keep their colours with a system-colour edge; the checked swatch and choice card get a `Highlight` border.
- 20747e9: Every animated component now reads reduced motion from Svelte's shared `prefersReducedMotion`, so they all agree and update when the setting changes while the page is open. `NavigationProgress`, `TabsScroller`, `BackToTop`, `TableOfContents`, `PullToRefresh`, `SwipeActions`, `WheelColumn`, `Carousel` and the scroll helpers no longer read `matchMedia` once on their own.
- ec421b8: `Combobox` and `Autocomplete` filter faster: the text filter folds the query once per keystroke, remembers each label it has folded, and passes a string locale to `toLocaleLowerCase` as a string, which V8 folds far faster than a one-element list. Matches are unchanged.
- cbb9f2b: Every context now comes from one typed helper with a private object key, so each setter and getter share one type. `Accordion`, `Toolbar` and `TooltipProvider` no longer use global `Symbol.for` keys: like every other context, they now match only within one copy of the package. Error messages for a missing provider are unchanged.
- e882bb1: A measured `VirtualList` (and the virtual `DataGrid`) no longer re-reads every row's key and size each frame new rows report their height: it patches its offsets from the first resized row. Long measured lists scroll with much less work per frame. Rows' keys must stay unique, as before.

## 0.11.1

### Patch Changes

- 4835365: Components no longer drop a caller's `on*` handler when they set their own for the same event: `CopyButton`, `Switch`, `FileInput`, `SearchInput`, `HotkeyInput`, `Dropzone`, `VectorCanvas`, `NavigationStack`, `ConsentSettings`, `AngleSlider`, `SplitterHandle`, `Rating`, `FormField`, `Button`, `IconButton`, `Menubar`, `EditableGrid`, `SwipeActions`, `ColorSwatchGroup`, `Listbox`, `TransferList`, `NavigationMenu`, `FabMenu` and `Truncate` now run the caller's handler first, then their own. Calling `preventDefault()` in `CopyButton`'s `onclick` skips the copy, in `SearchInput`'s `onkeydown` skips `onSubmit` on Enter, in `HotkeyInput`'s `onkeydown` keeps the key from being recorded, and in `ConsentSettings`' `onsubmit` keeps the draft unsaved.

  `KanbanBoard`, `SortableList`, `DashboardGrid`, `TagsInput`, `Dropzone`, `EditableGrid` and `CopyButton` now announce the same message twice in a row twice (a second refusal against a full column, a second copy within `resetAfter`), through one shared live region (`aria-live="polite"`, `aria-atomic="true"`).

  charts: the `/richtext` interpreter's `renderContextToSvg` names its `role="img"` root with `aria-label`, from `title` or else the new `label` option (default `'Chart data'`), and the Svelte `Chart` now falls back to `tableLabel` when the spec has no title, so neither emits an unnamed image and both name a chart alike.

## 0.11.0

### Minor Changes

- 112cc6a: Hotkeys: a chord recorded by `HotkeyInput` now fires on the same key press. The matcher reads a letter or digit from the physical key when Alt or Shift composes another character, as the recorder does, so `alt+k` fires on Option+K on a Mac and `$mod+shift+1` on Ctrl+Shift+1. Shift is now part of a letter, digit or named-key chord: `$mod+k` no longer fires on Ctrl/⌘+Shift+K, so it can't shadow `$mod+shift+k`. If you relied on `$mod+k` also catching the Shift variant, register `$mod+shift+k` as well. A punctuation chord such as `$mod+?` still matches with Shift held, since the character carries it. With a modifier held on a non-Latin-letter key, `HotkeyInput` records the layout's Latin letter where there is one (`$mod+a` on an AZERTY keyboard's A key) and the physical key otherwise.

  `Slider`: `snap` keeps a step or minimum written in exponent form (`1e-7`) on its grid instead of rounding every value to an integer.

  Formatting components (`DateTime`, `NumberFormat`, `RelativeTime`, `StatTile`, `ProgressBar`, `Pagination` and the rest) share one `Intl` formatter per locale and options instead of building their own, which cuts the cost of a list of them on the server and at hydration.

  The `@thomasfosterau/effect-forms-svelte` optional peer now admits `^0.6.0` and `^0.7.0` as well as `^0.4.2`. The getting-started guide shows how to point Tailwind's `@source` at only the families an app uses.

  Maps: `Map` keeps its static raster over the live map until the map has painted (or failed), rather than replacing it with an empty box on mount. While it covers the live map, the raster is hidden from assistive tech. `DynamicMap` loads Mapbox GL and its stylesheet in parallel and takes an `onsettle` callback, called when the map first paints or fails. `StaticMap` lets a caller override `loading` and `decoding`, and `Map` takes `eager` for a map above the fold.

## 0.10.1

### Patch Changes

- 54a22bc: Every component that renders a caller's URL now drops an unsafe scheme (`javascript:`, `data:`, `vbscript:` and anything other than `http:`, `https:`, `mailto:` and `tel:`) the way `Link` and `MenuItem` already did. This covers `Chip`, `IconButton`, `ToolbarLink`, `FloatingActionButton`, `FabMenu`, `Steps`, `Breadcrumbs`, `BottomNav`, `NavigationRail`, `NavigationMenu`, `FilterBar`, `Tabs`, `StackPage`, `Pagination`, `TaskList`, `ContextLinks`, `AuthCard`, `Embed`, `QRCode` and the form `action` / `formaction` of `ConfirmDialog`, `ConfirmButton`, `PromptDialog`, `ConsentBanner`, `ConsentSettings`, `EntityForm`, `SearchForm` and `IconButton`. An unsafe link renders as text (or as the button the component would be without one); an unsafe form action is left off, so the form posts to the current page.

## 0.10.0

### Minor Changes

- c144765: `Combobox` takes `autocomplete`, an autofill token for its posted id input: the browser's autofill can now choose an item, matched by id or label (ignoring case and accents). Text that names no item is undone, so `required` still blocks the form.
- 5575722: `Combobox` takes `multiple`: picks bind to `values` and show as removable chips, with Backspace and arrow keys between the input and the chips, polite add and remove announcements, one posted value per id, and `required` meaning at least one pick.
- a3b2638: `Calendar`, `RangeCalendar`, `DateField`, `DatePicker` and `DateRangePicker` take Effect's `DateTime`, a `Date` or an ISO string as well as a `DateValue`, and give a changed value back in the kind passed in. `minValue`, `maxValue` and `month` take any of them; `isDateDisabled`, `isDateUnavailable` and the `day` snippet receive the value's kind. A value that starts empty comes back as a `DateTime`, or as the `valueType` you set (`'iso'`, `'date'`, `'datevalue'`): an app binding an empty `DateValue` today should set `valueType="datevalue"`. `effect`, an optional peer, is now required by the `@thomasfosterau/components/dates` entry; the root barrel (including `DataGrid`'s date editor) doesn't need it.
- f092fd7: `Drawer` closes on a swipe toward its edge (touch only), asking `onCloseRequest` with the new reason `'swipe'` first. `swipeable={false}` turns it off; `data-swipe-ignore` keeps a touch inside from swiping.
- 0dd3c74: `fieldState(field)` in `/entity-form` turns an effect-forms `FieldHandle` into `FormField` props: visible errors, touched, filled and required.
- bfeb7b8: `MultiSelect` shows bits-ui's scroll arrows at the top and bottom of a list taller than its space, and caps the list at the space available below or above the trigger as well as 18rem. Typing on a closed `type="single"` trigger selecting the next match is now documented and tested.
- 3101a72: `MultiSelect` takes `type="single"`: one value bound through `value`, closing on a pick, for a custom single select whose options need more than text.
- 76712a6: New `ScrollRegion`: a natively scrolling box that becomes a named, focusable `region` only while its content overflows, and marks which edges hide content (`data-overflow-*` attributes and `--scroll-area-overflow-*` pixel distances for edge fades).
- 85584df: `VirtualList` keeps the rows in view where they are when rows are inserted above them (loading earlier messages in a chat) or measured rows above them change size, in every browser. The browser's own scroll anchoring is turned off inside the list so the two don't both correct.
- 1ff4727: `VirtualList` lays items out in lanes when its list element is a CSS grid: give it one through the new `listClass` (`grid grid-cols-3 gap-2`). The lane count and row gap are read from the computed style, so `repeat(auto-fill, …)` works and follows the width; the window counts rows of lanes, and `scrollToIndex` brings the row holding the item into view.
- 0abde45: New `VirtualTable`: a long read-only `<table>` that mounts only the rows in view, with a sticky header, `aria-rowcount` for the whole table and each row's `aria-rowindex`.

### Patch Changes

- 7c1846b: `Carousel` reads `prefers-reduced-motion` through `MediaQuery`, and follows the slide in view from an attachment, instead of effects. Turning reduced motion on while a carousel rotates now stops it.
- 5891860: Date components: arrow keys keep focus in a `Calendar` or `RangeCalendar` that starts without a value (a regression from taking `DateTime`). A whole date pasted into a `DateField` or `DatePicker` segment (ISO or the locale's numeric order) sets the value. An Escape that ends IME composition no longer closes the `DatePicker` calendar.
- 73d5fde: `DateField` puts the last date back when focus leaves with only some segments emptied, instead of leaving a half date that holds no value; emptying every segment still clears it. `FormField` no longer marks a field touched when its control moves focus into a popup before naming it with `aria-controls`, as `DatePicker` does when its calendar opens.
- f93cd7e: `PageHeader`, `FloatingActionButton`, `ListDetailLayout` and `Overflow` set up their measuring and scroll listeners in attachments instead of effects. No change in behaviour.
- d781d96: `SupportingPane` follows its breakpoint through Svelte's `MediaQuery`, and `BottomNav`, `Avatar` and auto-growing `Textarea` measure their elements in attachments, in place of `$effect`s. Behaviour is unchanged.
- f6c266b: `VirtualList` follows its scroller, and `DynamicMap` loads its map, from attachments instead of effects. No change in behaviour.
- 35a657d: Fewer `$effect`s: Toaster hears page visibility through `<svelte:document>`; ExpandableText, TagsInput, PasswordInput, FloatingPanel and Video wire their element through attachments; cleanup-only and run-once effects in LinkPreview, Dropzone, NavigationProgress, DashboardGrid, SortableList, ImageCropper and AudioPlayer move to `onMount`. No behaviour changes.
- b959abf: A `virtual` `DataGrid` follows its viewport's scroll and size from an attachment instead of an effect. No change in behaviour.
- 1eeef8b: `LinkPreview` stays closed after Escape when the card had opened under a resting pointer, instead of reopening on that pointer's late hover. It opens again once the pointer moves or the link takes focus.
- 6cd1dd8: `Menubar` no longer lets a pointer resting over another trigger switch away from a menu the keyboard just opened; hovering switches menus again once the pointer moves.
- b4ec1f4: Toasts stay pressable while a modal `Dialog`, `Drawer` or `BottomSheet` is open, and pressing one no longer closes the dialog.

## 0.9.0

### Minor Changes

- 3cd48b0: `Accordion` takes `orientation` (`'horizontal'` moves between headers with ← / → and lays the items out in a row). Each panel publishes `--accordion-panel-height` and `--accordion-panel-width` for animating it, alongside bits-ui's `data-state` and starting/ending style attributes.
- 939729d: feat(components): `Autocomplete`, a text input with suggestions whose text is the value

  `mode` follows `aria-autocomplete` (`list`, `both`, `inline`, `none`), `inline` draws the list in the page, and `name` posts the text as typed.

- be4c516: `Button` takes `focusableWhenDisabled`: disabled or loading, it stays in the tab order as `aria-disabled` and ignores clicks, Enter and Space. `IconButton` now accepts the same prop when `tooltip` is off.
- 15de1e9: `CheckboxGroup`'s `selectAll` parent now cycles mixed → all → none → the last mix (or all, when there was none), so a stray press doesn't lose a hand-picked selection. A press on an option forgets the mix.
- 1125916: `Checkbox` gains `readOnly` (focusable and announced with `aria-readonly`, but a click or Space changes nothing) and `uncheckedValue`, posted under `name` while the box is unticked.
- e5d8835: feat(components): `Combobox` filters by locale, ignoring accents, and `required` blocks the form

  A static `Combobox` list now matches without regard to case or accents, folding case by the context's locale, and takes `filter` (`'contains'`, `'wordStart'` or a function). `createTextFilter` and `foldText` are exported. A `required` `Combobox` now stops a wrapping form submitting until an item is chosen, and Escape on a closed one clears its text and selection.

- 84ad6e7: `ConfirmDialog` is now an alert dialog: it renders `role="alertdialog"`, a press outside no longer closes it, and it opens with focus on Cancel. `Dialog` takes a new `alert` prop for other questions the reader must answer.
- 4631608: `Badge` with a `colourToken` now honours `variant`: `soft` stays the default look, and `solid` fills the badge with the token's colour and writes its text in `contrast-color()` of it. `ColorSwatchGroup` draws the checked swatch's check in `contrast-color()` too, so it works for any colour the browser understands; the internal `contrastingInk` helper is gone.
- bb3c792: `Dialog` and `Drawer` take `onCloseRequest(reason)`, called before Escape, a press outside or the close button closes them; return `false` to keep them open. `CloseReason` and `CloseRequest` are exported. An Escape that ends IME composition no longer closes a dialog.
- 214aff8: feat(components): `Dialog` gains `modal` modes and `closeOnOutsidePress`

  `modal` is `true` (the default), `'trap-focus'` (focus stays inside, the page stays usable) or `false` (non-modal; focus moving out asks to close it). `CloseReason` gains `'focus-out'` for that request. `closeOnOutsidePress={false}` keeps a modal dialog open on a press outside.

- 5270597: Add `DirectionProvider` and a `direction` key on the components context. Sliders, `DropdownMenu`, `ContextMenu`, `NavigationMenu`, `ImageCompare` and `Lightbox` now follow it, falling back to the document's direction, so their arrow keys flip in right-to-left pages without a per-component `dir`. `ImageCompare` and `Lightbox` keep their `dir` prop as an override.
- 3f039d2: `DropdownMenu` takes `filterable` (a search box that hides non-matching items, with `filterLabel` and `emptyLabel`) and `openOnHover` with `openDelay` and `closeDelay`. A hover-opened menu doesn't take focus or lock scrolling, and a click on its trigger pins it open.
- 15865e1: `Dropzone` takes `accept` as a list as well as a string. An empty pick or drop now changes and reports nothing (it used to clear a single-file zone). A single-file zone given several files refuses them all as too many instead of keeping the first. A drop is refused inside a `<fieldset disabled>`.
- ddfb2e4: New `Editable`: text that opens an input from its edit button, saves through `onSubmit(next, signal)` and shows only the value it resolved to; a throw keeps the editor open with the message.
- 8cb0529: `Fieldset` takes `disabled`, the native attribute, which disables every control inside, nested fieldsets included.
- a80e518: `FormField` takes `validate`: the control's native constraint message (`required`, `type`, `pattern`, …) shows through `FieldErrors` and `aria-invalid` once focus leaves the field or a submit finds it invalid. App `errors` take precedence, the browser's bubble is suppressed, and a submit focuses the first invalid field. Pair it with `<Form novalidate={false}>`.
- c8e4a0b: `FormField` writes `data-focused`, `data-touched`, `data-dirty`, `data-filled` and `data-invalid` on its root, takes a bindable `touched`, a `filled` override, and `showErrors` (`'touched'` holds errors back until the field has been left). Focus moving into a popup the control owns doesn't count as leaving.
- 64efd1e: New `Form`: a `<form>` (with `novalidate` and the components context's `enhance`) that, after a submit or an enhanced request settling, focuses the first control marked `aria-invalid="true"` and selects its text. `focusFirstInvalid(form)` exports the same rule: an invalid group passes focus to its first enabled control, a radio to its group's checked radio, `form=` controls count, disabled ones are skipped.
- 296948b: `keyboardInset()` is a new attachment that writes `--keyboard-inset` while a touch device's software keyboard covers the bottom of the page. The pure detection behind it, `keyboardStep`, is exported too. `BottomSheet` and `SaveBar` now use it, so they sit above the keyboard instead of under it.
- 9c95ba7: `ProgressBar` takes `valueText` for a non-numeric reading ("3 of 10 files"). `Avatar` takes `onStatusChange`, reporting `'loading'`, `'loaded'` or `'error'` (a missing `src` is `'error'` at once), and exports the `AvatarStatus` type.
- 37f128d: New `@thomasfosterau/components/menubar` entry: `Menubar` and `MenubarMenu`, a desktop-app menu bar on bits-ui's `Menubar`. Its menus take the same `MenuItem`, `MenuSeparator`, `MenuCheckboxItem`, `MenuRadioGroup` / `MenuRadioItem` and `MenuSub` children as `DropdownMenu`, and its bindable `value` names the open menu.
- 550d0f6: feat(components): option groups for `Select` and `MultiSelect`, and `MultiSelect` gains `readonly` and native `required`

  A `FieldOption` takes a `group`, which `Select` renders as an `<optgroup>` and `MultiSelect` as a named group with a heading; `groupFieldOptions` splits a list into those runs. `MultiSelect`'s `readonly` keeps the list browsable but its selection fixed, and a `required` `MultiSelect` now blocks a wrapping form's submission while nothing is selected.

- 134dcaf: `Menu` and `NavigationRail` now move between their links with the arrow keys, stopping at either end. Every link stays in the Tab order. The same behaviour is exported as the `navigationArrows()` attachment.
- 0d4049f: `NumberField` takes `smallStep` (Alt+Arrow, a tenth of `step` by default), `allowWheel` (the wheel steps a focused field; off by default) and `onValueChange`, called with each typed value and each step. Arrow keys and the stepper now step from a typed, uncommitted value rather than the last committed one.
- d004630: `PinInput` takes `onReject`, called with typed or pasted text its `charset` refused, and `autoSubmit`, which submits the enclosing form through its own validation once the code is complete.
- fbfae62: `Popover` takes `modal` (`false`, `'trap-focus'` by default, or `true` to stop the page scrolling), `openOnHover` with `openDelay` and `closeDelay`, and the positioning props `alignOffset`, `avoidCollisions`, `collisionPadding`, `sticky`, `hideWhenDetached` and `anchor`.
- 5cd6e39: feat(components): `positioned`, an attachment that places a popup against an anchor with CSS anchor positioning

  For popups bits-ui doesn't own. It flips, then shifts, hides while the anchor is out of view, and writes `--anchor-width`, `--anchor-height`, `data-side` and `data-anchor-hidden`. `positionArea`, `positionFallbacks` and `sideOf` are exported too.

- 0af9dd8: `RadioGroup` gains `readOnly` (the arrow keys still move focus, but nothing can be picked; `aria-readonly` on the group), and an option can be read-only on its own through `FieldOption`'s new `readOnly`. Enter no longer picks an option, as with a native radio.
- 503ef48: `Select` takes an `option` snippet for rich option content (an icon or swatch beside the label) where the browser has customizable select, which daisyUI's `select` already turns on with `appearance: base-select`. Other browsers show each option's `label`.
- 2451869: `Slider` gains `largeStep` (Shift with an arrow, Page Up and Page Down; a tenth of the scale by default, as before), and in range mode `minStepsBetweenValues` and `thumbCollisionBehavior` (`'swap'`, the default and the old behaviour, `'push'` or `'none'`). Page Up and Page Down now go through the same rule, so they stop at a neighbouring thumb unless it pushes.
- b38742b: `SortableList`: while a row is held from the keyboard, activating another row's handle drops it at that row's place, and moving focus between handles no longer cancels the move. The list, the held row and its handle carry `data-moving`, and the row it would land next to carries `data-drop-position="before" | "after"`.
- 284fa8f: `Toggle` is now `Switch`, matching bits-ui and other kits; `Toggle` stays exported as a deprecated alias. `Switch` gains `readOnly` (focusable, but a click or Space changes nothing), announces `required` through `aria-required`, and takes `uncheckedValue`, submitted under `name` while the switch is off.
- 8d777d9: `Table`'s `pinRows` takes `'page'`: the header (and `foot`) stick to the page, below a pinned `Navbar`, while the table still scrolls sideways. It uses single-axis scroll containers (`overflow: auto clip`), so it works where the browser supports them; elsewhere the header scrolls with the page.
- b517d40: `Tabs` in panels mode takes `activateOnFocus` (off: arrows move focus and Enter or Space selects), `orientation` (`'vertical'` puts the tabs beside the panel), `loop`, and `keepMounted` (off: only the selected panel renders).
- 91705d7: Post toasts from outside components: `createToaster()` returns a toaster any module can post to, and `<Toaster relay={toaster}>` shows its toasts, including those posted before it mounted. A new `@thomasfosterau/components/toaster-service` entry offers the same toaster as an Effect service (`ToasterService`, `ToasterService.layer(relay)`, `UnknownToast`); `effect`, an optional peer, is required by that entry only.
- 9b23609: `ToasterApi` gains `update(id, changes, durationMs?)` and `promise(work, { loading, success, error })`, a sticky loading toast that becomes the outcome. F6 moves focus into the `Toaster` region while it holds a toast, and back again; the region is now `role="region"`, so its `aria-label` names a landmark.
- 63572c4: A disabled `ToolbarButton` now stays in the toolbar's arrow-key order as `aria-disabled` (its clicks cancelled), so a reader finds it and hears that it is unavailable. `focusableWhenDisabled={false}` restores the old behaviour.
- 45489fa: `ToggleButton`, `ToggleGroup` and the `Toolbar` family no longer use bits-ui. `ToggleButton` is a native `<button aria-pressed>`; `ToggleGroup`, `Toolbar` and `ToolbarToggleGroup` share one roving-focus implementation, which mirrors the arrow keys in RTL. Roles, names, states and keys are unchanged, except:

  - New `ToolbarInput`: a text field in a toolbar's arrow-key order, which keeps ← / → for its caret until the caret reaches the end they point to.
  - New `disabled` on `Toolbar`. A disabled `ToolbarToggleGroup` item, group or toolbar now stays in the arrow-key order as `aria-disabled` rather than being skipped.
  - The toolbar takes its arrow keys before its controls do, so a menu trigger in a vertical toolbar leaves ↑ / ↓ to the toolbar.
  - Before script runs, every toolbar and toggle-group item is its own Tab stop.

- d29e4e8: New `TooltipProvider`: the `Tooltip`s inside it share one state, so once one has shown the next opens without the delay, and one shows at a time. A lone `Tooltip` still needs no provider. `Toolbar` wraps its controls in one. `Tooltip`'s `openDelay` now defaults to its provider's (400 ms alone, as before).
- 5b1033d: `Tour` and `TourAnchor` (`/tips`): a guided sequence of anchored steps with Next, Back, Skip and "Step 2 of 4", remembered as one tip in a `TipStore`. A step whose anchor isn't mounted is skipped.
- b199a62: feat(components): `VirtualList` gains `followEnd`, and removing the focused row keeps focus in the list

  `followEnd` starts the list at its end and keeps the end in view as rows are appended while the reader is there, for a chat or a log. Removing the item whose row holds focus now moves focus to the row that takes its place, rather than dropping it to the page.

- 2e00a32: Copy and wrapping rows wrap more evenly. `Alert`, `Card` bodies and `EmptyState` descriptions use `text-wrap: pretty`, so a paragraph doesn't end on a single word. `Heading` and the `EmptyState` title use `text-wrap: balance`. `ChipGroup` and `FilterBar` balance their rows with `flex-wrap: balance` where the browser supports it, so the last row isn't left with one item. `Cluster` takes a new `balance` prop that does the same. Browsers without these features wrap as before.

### Patch Changes

- 843b0fc: `Accordion` and `Navbar`'s menu toggle no longer use bits-ui. Their roles, names, states and keys are unchanged. `--accordion-panel-height` and `--accordion-panel-width` now hold the panel's measured size in pixels (bits-ui's `--bits-accordion-content-*` variables are gone), a closing panel stays shown with `data-ending-style` until its transitions finish, and ↑ / ↓ / ← / → between headers follow `DirectionProvider`.
- 82fdcc7: `ContextMenu`'s long press on touch and pen now opens after 500 ms held within 10 px (it was 700 ms, cancelled by any movement), and a press outside just after it opens no longer closes it. A right-button release at the point the menu opened no longer picks the item under it.
- 992085c: Drop the JavaScript fallbacks for features that are now Baseline. `PageHeader`'s collapsing title runs only on a CSS view timeline (a browser without scroll-driven animations shows no compact bar), `Textarea`'s `autoGrow` relies on `field-sizing: content` (without it the field keeps `minRows` lines and scrolls), and `WheelColumn` commits on `scrollend` alone.
- ffd1785: `EventCalendar` with no `view` now picks the agenda from its own width (under 640px as it mounts) rather than the viewport's, so a calendar in a side panel or a narrow column opens on the agenda, and a wide one on a phone in landscape keeps the month.
- 589b688: A virtualised `EditableGrid` sets `scroll-axis-lock: none` on its scroller, so a diagonal swipe pans the grid diagonally instead of locking to one axis, in browsers that support it.
- 9d80cae: `LinkPreview` places its card against the line of a wrapped link that the pointer rested on (the first line for keyboard focus), rather than against the whole link's bounding box.

  Escape now closes the card at once. Before, a pointer resting where the card opened cancelled bits-ui's delayed close, so Escape did nothing.

- ee1ef27: In right-to-left pages, Left and Right now swap in `TagsInput`'s tag row, `EventCalendar`'s month grid and an editable `DataGrid`, following the components context's direction or the document's.
- 8274dfd: In a `ToggleGroup` or a `Toolbar`, an arrow key with Alt, Ctrl, Meta or Shift no longer moves focus or changes the selection, so those shortcuts stay the browser's and the app's.
- fe26462: `NavigationMenu` closes a section's panel when focus leaves the section, for example on Tab past its last link. Before, the panel stayed open behind the next trigger.
- 0764a10: `RadioGroup`, `ColorSwatchGroup` and `Rating` no longer use bits-ui. `RadioGroup` and `ColorSwatchGroup` are native `<input type="radio">`s under a `role="radiogroup"`: one tab stop, arrows (all four, wrapping, ← / → following `DirectionProvider`) that move and pick, read-only options that take focus without being picked, and native form posting under `name`. Their radios now report `checked` natively rather than `aria-checked`, and `RadioGroup` draws its marker with daisyUI's `radio`. `Rating` is a hand-rolled slider with the same keys, digit entry, half steps, hover preview and first-star clearing; its star wrappers are now `[data-rating-item]`.
- 5c8b0b5: `RangeCalendar` now previews a range while the end is still being chosen. The days from the start to the hovered or focused day show as a lighter band, across every month shown. Escape clears a start that has no end yet.
- 2ea6165: `ReferenceList` and `FootnoteList` now grow when a citation or footnote registers after they render, and a `TipStore`'s state is reactive, so anything reading `getState` or `shouldDisplay` in a template follows `dismiss`, `complete` and `resetAll`.
- 94d57d2: `Slider`, `ColorPicker`'s hue and opacity strips and `ImageCompare` no longer use bits-ui; they share one internal slider engine. Roles, names, values and keys are unchanged (arrows, Shift+arrow, Page Up / Page Down, Home / End, ← / → mirrored in RTL), as are thumb collisions and `minStepsBetweenValues`. A press anywhere on the track picks up the nearest thumb and drags it; in `swap` mode a dragged thumb that crosses its neighbour hands focus over. `Slider`'s ticks and fill are positioned with inline styles.
- b56855b: `Tabs` panels mode (and its `scrollButtons` scroller) no longer uses bits-ui. It is a hand-rolled APG tab widget on the same roving-focus implementation as `Toolbar` and `ToggleGroup`. Roles, names, states and keys are unchanged, except that the arrow keys now mirror under RTL, and before script runs every tab is its own Tab stop.
- 0025cdf: `TreeView` swaps Left and Right in right-to-left pages: Left expands and Right collapses. `TreeView`, `Cascader` and `SortableList` now also follow a `DirectionProvider`, falling back to their own element's direction.
- 706440e: Typeahead in `Listbox`, `Cascader`, `TreeView` and `WheelPicker` now shares one implementation:

  - A doubled letter matches a label that starts with it doubled ("Aaron" for "aa"). Otherwise it keeps cycling.
  - A key that matches nothing clears the query.
  - Space types a space while a query is under way, so "New York" can be reached; after a pause, Space selects as before.
  - IME composition and Alt, Ctrl or Meta chords no longer type.

## 0.8.0

### Minor Changes

- 9c69ac6: Add `YouTubePlayer`: a YouTube video on `youtube-nocookie.com`, behind `Embed`'s click-to-load facade, whose `paused`, `currentTime`, `volume`, `muted` and `playbackRate` bind both ways, with `duration`, `playerState` and `ready` to read and `onReady`, `onStateChange`, `onEnded` and `onError` callbacks. It speaks the IFrame Player API's message protocol itself, so no YouTube script runs in the page; it accepts messages only from its own iframe and origin, and sandboxes the iframe. `Embed` gains a `frame` snippet that renders the loaded content in place of its default iframe.

### Patch Changes

- b7a1ba7: `PageHeader` keeps its actions beside the title on narrow screens, wrapping them below only when the title would get less than 12rem.

## 0.7.0

### Minor Changes

- 56601cd: `EventCalendar` adds `week` and `day` views: time grids over `hours` (`[6, 22]` by default) with an all-day strip, events positioned by time but in time order in the DOM and named with their times, and overlapping events packed into side-by-side columns. `onSlotSelect(start, end)` reports a slot dragged over the hours or offered by each day's "New event" button, snapped to `slotMinutes`. Previous and Next move by the view's unit and name it (`weekUnitLabel`, `dayUnitLabel`), and the heading shows the visible range. The view switch now offers all four views by default, and `viewLabels` takes any subset of them. Dragging to move or resize an event is not part of this release.
- 505b1a6: `Tabs` in `panels` mode takes `scrollButtons`: a tab list that doesn't fit scrolls horizontally, with "Scroll tabs left" and "Scroll tabs right" buttons (`scrollLeftLabel`, `scrollRightLabel`) that show only while it overflows and disable at either end. They sit outside the `tablist` and out of the Tab order; the focused or selected tab scrolls into view, so the arrow keys still reach every tab.
- c426332: `Toolbar` and `ButtonGroup` take their controls as `items` and an `item` snippet, and with `overflow` move the ones that don't fit into a trailing "More" menu. In a `Toolbar`, "More" is the last arrow-key stop, hidden controls leave the arrow-key order and the toolbar stays one Tab stop. `Overflow` gains a `trigger` snippet for rendering the "More" button and an `onHiddenChange` callback, and marks a hidden item's attributes with `data-overflow-hidden`.

### Patch Changes

- c79891e: `Dialog` and `LeaveGuardDialog` show their box again. daisyUI 5 keeps a `modal-box` at `opacity: 0` unless it sits inside an open `.modal`, which bits-ui's portalled content never does, so the box was invisible behind its scrim. The box now opens itself on `data-state="open"`, fading and scaling in from `@starting-style` and back out on close.
- 6905c5d: Fewer `$effect`s: client-only checks (`ShareButton`, `ThemeToggle`, `HotkeyBadge`, `HotkeyInput`, `ColorEditor`, mapbox `Map`) run in `onMount`, `CodeBlock` watches its overflow from an attachment, `CopyButton` clears its timer in `onDestroy`, and `JsonView`'s search status is a writable `$derived`. Behaviour is unchanged.
- e9a4df3: Security: `Link`, `LinkButton`, `ExternalLink` and `MenuItem` drop an `href` whose scheme isn't `http:`, `https:`, `mailto:` or `tel:` (relative URLs still pass), so a `javascript:`, `data:` or `vbscript:` URL can't reach the anchor. `Link` and `ExternalLink` then render their text without a link, `LinkButton` renders as disabled, and `MenuItem` becomes a button that calls `onSelect`.
- 8e9d718: `PageHeader` `scrollBehavior="collapse"` fades its compact title on a CSS view timeline where the browser supports scroll-driven animations, so no scroll handler runs; elsewhere the scroll handler stays as the fallback. The compact bar also follows `--navbar-offset` as it changes, so it stays under a hide-on-scroll `Navbar`.
- 2197c46: Security: components that render caller-supplied URLs or colours no longer pass unsafe values through.

  - `EventCalendar` events, `Timeline` entries, `CreditList` credits, the `url` of `BookCitation`, `ReportCitation`, `ScholarlyArticleCitation`, `ThesisCitation` and `ReferenceList` entries, and `Infobox` / `InfoboxRow` links are linked only when the URL is relative or uses `http:`, `https:`, `mailto:` or `tel:`. Any other scheme, such as `javascript:` (including obfuscated forms like `\tJaVaScRiPt:`), renders without the link; an `EventCalendar` event falls back to its button and `onEventSelect`.
  - `ColorSwatchGroup` fills a swatch only when its `value` is a CSS colour, so a value such as `red; background-image: url(…)` can no longer add declarations to the inline style.
  - `Image`'s `lqip` placeholder percent-encodes quotes, backslashes and line breaks in `src`, so it can't end its CSS string.

## 0.6.0

### Minor Changes

- 60670af: Add `ActionChip` (assist, filter and suggestion chips) and `ChipGroup` to `ui`, as presets over `Button`, `LinkButton` and `ToggleButton`, which gain a `shape` prop (`'default' | 'pill'`) backed by a new `buttonShape` table.
- f1a2f2a: Add `AngleSlider`: a round dial for an angle or bearing. An APG slider that wraps from 359° to 0°, dragged anywhere on the dial or stepped with the arrow, Page and Home/End keys; marks, `restrictToMarks`, compass marks with the compass point in `aria-valuetext`, a part range, `zero` north or east, `onCommit` once per drag, and the value posted under `name`. Also exports `compass8`, `compass16` and the `AngleZero` type.
- d4fe23c: Add `AudioPlayer` to `media`: themed controls over a native `<audio>` (play/pause, seek with elapsed and remaining time, skip, speed, mute and volume), an optional transcript disclosure, focus-scoped shortcuts and Media Session metadata. Also exports its time helpers (`formatClock`, `spokenTime`, `clampTime`). `formatDuration` now formats a zero duration as "0 seconds" instead of throwing when `Intl.DurationFormat` is present.
- 6cd7761: `AuthCard`: the centred card for a sign-in, sign-up or password-reset page, with its POST form, hidden redirect field, heading, form errors, email field, the page's own fields, a link to the sibling page and a submit button that shows a pending label. `EnhanceForm` takes an optional second argument, a `FormSubmission` (`onSubmit`, `onResult`), which a component with a pending state passes so the app's enhancement can report the request's lifecycle; an existing one-argument `enhance` still works.
- 9c8af3a: `BottomSheet`: a finger pulling down on the sheet's body while it is scrolled to the top now drags the sheet, as on iOS. Every other touch on the body still scrolls it natively, and a mouse on the body never drags.
- a6ad4a8: `BottomSheet` takes `interactiveBelow`: the highest detent at which a modal sheet leaves the page usable (no overlay, focus trap, scroll lock or `aria-modal`). Above it the sheet is modal as before.
- ae9b7d7: Add `Cascader`: pick a path through a hierarchy from cascading listbox columns in a popover, with → / ← / Enter and typeahead, children loaded on demand through `loadChildren` (aborted when the reader moves on), search across every level (in memory or through `search`), `selectParents`, a one-column drill-down with a Back button below `sm`, and the leaf value or the whole path posted under `name`. Also exports the `CascaderNode` type.
- 2e354e6: `RadioGroup` and `CheckboxGroup` take `variant="cards"`: a responsive grid of selectable tiles with a title, an option `description` as the accessible description, a check badge on the chosen card, and `columns`, `indicator` and a `card` snippet to shape them.
- 59f1c28: Add `ColorSwatchGroup` to `fields` (one colour from a palette of named swatches, on bits-ui's `RadioGroup`), and `ColorPicker` on a new `@thomasfosterau/components/color-picker` entry: swatches plus a custom HSV editor (saturation and brightness square, hue and opacity strips, hex field, eyedropper) in a popover, writing hex, `rgb()`, `hsl()` or `oklch()`.
- 3271f8f: `Combobox` takes `onCreate(query, signal)`: a query that matches no option exactly ends the list with a "Create ‘query’" option, and choosing it selects the item the promise resolves to, with a busy state, a polite status and an error message (`createLabel`, `creatingLabel`, `createErrorLabel`). It works with a static list and with `onSearch`.
- f8aa21b: Add `ConsentBanner` and `ConsentSettings` with a consent store (`createConsent`, `setConsent`, `getConsent`, `hasConsent`, `category(id)` for `Embed`'s `consent`) and a `cookieStorage` helper. Accept and Reject have equal weight, the banner is a plain region rather than a dialog, the confirmation takes focus, and with `action` the choice posts before scripts load.
- d3c1666: `setComponentsContext` takes an app-wide `enhance` for POST forms. `ConfirmDialog` and `PromptDialog` in form mode use it when they are given no `form.enhance` of their own, so a SvelteKit app passes `$app/forms`' `enhance` once in its root layout instead of at every call site. The new `EnhanceForm` type names its signature.
- fdcbd27: Add `ContextualHelp`, an ⓘ or ? button beside a label, table header or stat that opens an explanatory popover on click (never hover), with an optional "learn more" link. `FormField` takes a `help` snippet that renders beside the label but outside the `<label>` element.
- 0a82fb5: Add `DashboardGrid`: tiles the reader arranges in edit mode, by dragging or keyboard (Space, arrows, Space) on a Move handle or through a tile menu with size presets, move up, down, to start or end, and remove. Add widget brings removed tiles back, and Reset layout restores `defaultLayout` after a confirmation. The bindable `layout` is stored at the widest column count; a narrower grid stacks the tiles in reading order. The DOM order always follows the layout, and every change is announced.
- b50db11: Add `DiffView`, a line-by-line diff of two texts in a unified or side-by-side table, with word highlights in changed lines, collapsed unchanged runs and line numbers. Every changed line is prefixed "Added:" or "Removed:" for screen readers. The line diff it runs on (`diffLines`, `diffBlocks`, `splitRows`, `diffWords`, `diffSequences`) is exported.
- dd5319f: Add `Embed`, a click-to-load facade for YouTube, Vimeo, Google Maps and allow-listed iframes: nothing loads from the provider until the reader presses play, a plain link reaches the content without it, and an optional `consent` gate grants a category before loading. `embedSource` maps a provider and id to the iframe source.
- b2e8ee9: `EntityForm` renders a `text` entry over a boolean-kind field as a No / Yes `Select` posting `"false"` / `"true"`, so apps no longer need a `BooleanSelectField` widget. The option text comes from the new `trueLabel` / `falseLabel` props (`'Yes'` / `'No'`), or per field from `fieldProps[key]`.
- 684d819: Add `EventCalendar` on a new `@thomasfosterau/components/calendar` entry: dated events in a month grid (an APG grid with roving focus, Page Up/Down by month, Enter into a day's events and "n more" in a popover) or an agenda list (the default below `sm`), with Today / Previous / Next, a view switch, all-day and timed events in a chosen time zone, the locale's first day of the week, and `loadRange` to fetch the visible range with an abort on navigation.
- d01e05d: Add `FloatingActionButton` (fixed or inline, sm/md/lg, optionally extended with a label that collapses on scroll, rendered as a link with `href`) and `FabMenu`, a speed-dial disclosure revealing a labelled group of actions.
- 39364aa: Add `FloatingPanel`: a draggable, resizable, non-modal panel confined to a boundary element, with minimise, maximise and close, edge snapping, keyboard move and resize from its title bar with announcements, click-to-front stacking, and F6 focus cycling between panels and the page.
- ea3cdab: Add `HotkeyInput`, a field that records a keyboard shortcut (platform glyphs, a spoken description, refusal of browser-reserved and already-used chords), and `HotkeyEditor`, a settings table for rebinding, disabling and resetting every registered command, with a switch for single-key shortcuts (WCAG 2.1.4). The hotkey registry gains `overrides` and `onOverridesChange`, `setBinding`, `reset`, `conflicts`, `bindings`, `singleKeyEnabled` and `pause()`; `HotkeyProvider` does nothing while it is paused. Also exports the recording helpers (`chordOf`, `chordParts`, `defaultReservedHotkeys`, …).
- f824a20: Add `ImageCompare` to the `media` family: two images stacked under a draggable divider for before/after views. The divider is a bits-ui slider, so it is keyboard-operable (arrows, Page Up/Down, Home, End) and announces its position.
- 2c817b2: Add `ImageCropper`: frame a chosen image under a fixed crop frame at any aspect ratio, with drag, wheel and pinch to pan and zoom, quarter-turns, optional straightening, a round avatar mask, full keyboard control with a live readout, a bindable crop `area` in source pixels and an `api.toBlob()` export.
- e222d5a: `ImageInput` takes a `crop` option that opens `ImageCropper` in a dialog once a file is chosen. `output: 'area'` binds the crop as `area` and posts it beside the original file; `output: 'blob'` replaces the file with the cropped image. Cancel keeps the uncropped file and returns focus to the file input. `ImageInput` also now calls its own `onSelect`, which it used to drop.
- f32fec3: `Image` gains loading phases: a `placeholder` (a tiny preview, a colour or a skeleton) painted as the image's background while it loads, a fade-in once loaded (`fade`), an error `fallback` that keeps the alt text visible with an optional Retry (`retryable`, `errorLabel`, `retryLabel`), and a bindable `phase`. `thumbHashPlaceholder` decodes a ThumbHash into a placeholder, with a vendored MIT decoder (`thumbHashToRgba`, `thumbHashAverage`, `thumbHashAspectRatio`, `thumbHashBytes`, `rgbaToDataUrl`).
- 342cd03: Add `JsonView`, a read-only tree of any JSON-compatible value on `TreeView`. Nodes are named as they read ("count: 12, number"). It has a filter that keeps ancestors and counts matches, Expand all and Collapse all, Ctrl/⌘+C and toolbar copying of a node's value or JSONPath, long-string truncation, cycle markers and a `renderValue` snippet. `formatJsonPath` and the `JsonEntry`, `JsonKind` and `JsonPathSegment` types are exported with it.
- 34c468a: Add `KanbanBoard`: columns of cards that move within and between columns by handle drag, by keyboard (pick up, move, drop, cancel) or through a "Move to" menu, with announced steps, column counts, optional enforced work-in-progress limits and `onMove` persistence that rolls back on rejection.
- 3b92866: `KanbanBoard` shows its columns as tabs when the board is narrower than `narrowWidth` (640 px by default), with each tab named by its column's count. A card moved to another column brings that column's tab forward. Turn this off with `tabsOnNarrow={false}`; `tabsLabel` names the tab strip.
- 9a6b27d: `LanguageSwitcher`: a locale picker that names each language in its own language through `Intl.DisplayNames`. It is one toggle naming the other language when there are two locales and a `DropdownMenu` when there are more, with links (`href`) or an in-place `onSelect`. `languageEndonyms` exposes the naming on its own.
- 4c70d14: Add `Lightbox` to the `media` family: a full-screen viewer for one image or a set, on bits-ui's `Dialog`, with zoom (pinch, Ctrl+wheel, double-click, buttons), pan when zoomed, previous/next by swipe, keys or buttons, captions, an "n of m" counter and an optional list of thumbnail buttons.
- 49b5920: Add `LinkPreview`, a card of supplementary detail shown while a link is hovered or keyboard-focused, on bits-ui's `LinkPreview`. The link keeps its own semantics (bits-ui's button and popup attributes are dropped), the card is outside the Tab order, and `load` fetches its data once, with an `AbortSignal` and a skeleton while pending.
- b2eb1fa: Add `MaskedInput`: a `TextInput` that formats structured values as they are typed, with literals shown only once earned, the caret kept through mid-string edits, Backspace and Delete stepping over separators, paste stripped to raw, a wrong-kind keystroke announced once, and `formatOn="blur"`. Posts the raw value under `name` (or the formatted one with `submitFormatted`). Also exports `maskPresets` (`auMobile`, `auPostcode`, `card`, `isoDate`), `cardBrand`, `luhnValid` and the `Mask` and `MaskPreset` types.
- 30844df: Add `MentionInput`: a textarea (or single-line input) where trigger characters open caret-anchored suggestions, inserting mentions stored with stable ids as `@[label](id)`, with whole-token Backspace, IME-safe triggers and announced results; plus `parseMentions` and `serializeMentions` for the stored format.
- e421d3c: Add `Meter`, a measurement within a known range on a native `<meter>` with `low`, `high` and `optimum` thresholds, and `RadialProgress`, a daisyUI ring that is a `progressbar` (or indeterminate) by default and a `meter` with `kind="meter"`. Also adds the `radialSize` table to `feedback/sizes.ts`.
- c62be79: Add `NavigationMenu`, site navigation whose top-level entries are links or open a panel of links, on bits-ui's `NavigationMenu` (the disclosure navigation pattern, with no `role="menu"`), and a vertical `Disclosure`-per-section form for `Navbar`'s narrow-screen menu. Adds the `NavigationSection` and `NavigationLink` types.
- 00db84b: Add `NavigationProgress`, the thin top-of-page bar for client-side navigation and long requests, driven by a per-app store (`setNavigationProgress`, `getNavigationProgress`, `createNavigationProgress`) with counted `start()`/`done()` and real progress through `set` and `increment`. It shows nothing for quick operations, reports no value while it trickles, and holds still under reduced motion.
- 0e8b534: Add `NavigationStack`, `StackPage` and `createNavigationStack()`: drill-down screens with push and pop view transitions, a Back link named for the previous screen, a touch edge-swipe back, and focus moved to the new title on a push and back to the opened row on a pop. Routing stays the app's: report navigations with `stack.onNavigate(navigation)` from SvelteKit's `onNavigate`. `theme.css` gains the slide keyframes.
- 13c721d: Add `Overflow` to `ui`: a row that shows as many items as fit and moves the rest, lowest priority first, into a "More" menu loaded on first use. `Tabs` (links mode) and `Breadcrumbs` take an opt-in `overflow` prop built on it; `Breadcrumbs` collapses its middle crumbs behind a "…" button named `moreLabel` ("Show path").
- 4624c8c: Add `PivotTable` to `data`: a cross-tab of flat records with sum, count, distinct count, mean, median, min, max or custom aggregates, date bucketing, filters, collapsible row groups, subtotals and totals, rendered as a `<table>` whose cells name every header through `headers`, with a menu-driven field configurator. The `pivot` engine is exported too.

  `MenuSeparator` and `MenuRadioGroup` in a `DropdownMenu` or `ContextMenu` now lay out as one rule and one column of choices, rather than taking daisyUI's menu-item grid.

- ce73d7c: Add `PullToRefresh`: pull down from the top of a list on a touch screen to run `onRefresh(signal)`, with a Refresh button (shown for a mouse, visually hidden on touch), an optional `hotkey` and a bindable `refreshing` as equivalents, and progress announced in a live region.
- a5ba176: Add `QRCode` on a new `@thomasfosterau/components/qr` entry: a value as one accessible SVG path, with error correction, a quiet zone, an optional logo, SVG download and an expiring state. The encoder is a vendored copy of Nayuki's MIT-licensed `qrcodegen`, so there is no new dependency and the root barrel is unchanged.
- e6c8bf1: `Navbar` gains `scrollBehavior` (`'pinned'` or `'hide-on-scroll'`, which comes back on scroll up or focus and stays pinned under reduced motion), `elevateOnScroll` and `scrollContainer`; a stuck bar sets `--navbar-offset` and `scroll-padding-top` so anchors land below it. `PageHeader` gains `scrollBehavior="collapse"` with `collapsedTitle`: an `aria-hidden` compact title fades in as the large title scrolls away, keeping one heading and no layout shift.
- 3ec1235: `/seo` exports `setSeoContext`: `Head`'s site-wide defaults (site name, title separator, fallback description, pathname, `canonicalHref`, locales, `og:locale`, feeds, robots, default image, share-card path and alt, Twitter card and site), set once in the root layout so pages pass only what is their own. A prop on `Head` always wins. `Head`'s `feed` also takes several `FeedLink`s, and a blank `description` now falls back to the site's when one is set.
- 0c8f554: Add `SignaturePad`: draw a signature as SVG strokes (Undo, Clear, one stroke at a time for palm rejection) or type a name instead, the keyboard path, in `Draw` / `Type` tabs. Posts the SVG under `name`, blocks the form while empty when `required`, and warns in development when `allowTyped` is off. Also exports `signatureToPng` and the `SignatureValue` type.
- c86fc94: Add `SplitButton`: a default action (a `Button`, or a `LinkButton` with `href`) joined to a menu button of alternatives, as two Tab stops. The chevron is named by `menuLabel`; `primaryDisabled` disables only the main part, and `loading` marks it busy.
- d92e77e: `SupportingPane` takes `compact="sheet"` to present its panel below `expandAt` as a `BottomSheet` rather than a `Drawer`, with `sheetDetents` for the sheet's heights.
- 66faf09: Add `SwipeActions` and `SwipeGroup`: swipe a list row sideways on a touch screen to reveal its leading or trailing actions, with an optional full swipe that runs the first. A "More actions" menu on every row holds all its actions, so nothing depends on the gesture, and a `SwipeGroup` keeps one row open at a time.
- eea1462: Add `TableOfContents`, an "On this page" navigation collected from a container's headings (or given `entries`), nested by level, with an `IntersectionObserver` scroll-spy marking the section in view as `aria-current="location"`. A click scrolls, moves focus to the heading and replaces the hash; below `collapseBelow` it folds into a disclosure. Also exports `nestEntries`, `collectHeadings` and the `TocEntry` types.
- cf78de2: Add `TaskList` and `TaskListItem`: tasks done in any order, each a link described by its hint and status ("Completed", "In progress", "Not started", "Cannot start yet", "There is a problem"), optionally grouped into headed sections under a "You have completed n of m tasks" summary and progress bar.
- 1a298e1: Add `TransferList`: two listboxes, available and chosen, with buttons, Enter and double-click to move options between them, optional ordering (`orderable`: Move up/down, Alt+↑/↓) and filtering (`searchable`), a polite announcement of each move, and the chosen values posted in order under `name`.
- dda5946: Add `TreeSelect`, a select-like field whose popover is a searchable tree: pick one node, or with `multiple` check many, with tri-state parents and a `strategy` for what a whole checked subtree reports. `TreeView` gains a checkbox mode (`checked` and `onCheck`), rendering `aria-checked` instead of `aria-selected`.
- d60320a: Add `Truncate`: one line of text cut at the end, start or middle ("IMG_2024…_0412.jpg"), with the full text kept for screen readers and copying and a tooltip only while it is cut. `truncateText`, `defaultKeepEnd` and `canvasMeasure` are the measured cut as functions.
- ccf4b05: Add `WheelPicker` to `fields`: scroll-snapping wheel columns for a compact multi-part value, each column an APG spinbutton with arrow, page, Home/End and typeahead keys. Add `TimeWheel` and `DateWheel` to `@thomasfosterau/components/dates`, building their columns from the locale's date and time format, and re-export `CalendarDate` there.

### Patch Changes

- a51fdeb: `Infobox` renders nothing when it has no title, image, present row or children, instead of an empty bordered rail and an empty landmark.
- 2969546: `ListRow` logs its "focusable element in `trailing`" warning only in development, through `esm-env`'s `DEV` (now a dependency).

## 0.5.0

### Minor Changes

- a8e4098: New `BottomSheet` in `feedback`: a panel that rises from the bottom edge and rests at one of several `detents` (fractions of the viewport height, or `'content'`), with a bindable `detent`. Its grabber is a focusable `role="slider"` (`handleLabel`, `detentLabels` as `aria-valuetext`) moved by ↑/↓, Home and End, or dragged with the pointer: it snaps to the nearest detent, or one further on a flick, and dragging below the lowest closes it while `dismissible`. Modal by default, on the same dialog frame as `Drawer`; `modal={false}` renders a named region that leaves the page usable, where Escape collapses rather than closes. New type `SheetDetent`.
- 89ba5de: `DataGrid`: copy and paste a cell. In an editing grid's navigation mode, Ctrl/⌘+C copies the focused cell's text (its `format`, a date's ISO form, else the value), and Ctrl/⌘+V pastes into an editable cell: the text is read as its editor would read it (`parse` for text, a number, a select option by value or label, an ISO date), checked by `validate` and committed as one undoable edit without moving. Text the cell cannot take commits nothing and marks the cell in error with the new `pasteFailedLabel` (default "That can't go in this cell.") or the validation messages.
- 72bf89d: `DataGrid` (editing): Shift+arrow keys select a block of cells (`aria-selected`, with `aria-multiselectable` on the grid), which Ctrl/⌘+C copies as tab-separated lines. A block pasted from a spreadsheet fills the cells from the block's top-left or the active cell, and one value pasted over a selected block fills every cell in it: all or nothing, as one undoable edit. A block that runs past the grid announces the new `pasteOutsideLabel` prop.
- 2690757: `DataGrid`: undo and redo for cell edits (#424). An editing grid keeps an undo history (`undo`, on by default): in navigation mode Ctrl/⌘+Z undoes the last committed edit and Ctrl/⌘+Shift+Z or Ctrl+Y redoes it. In `'batch'` an undo restores `changes` to its previous state; in `'cell'` it calls `onCellCommit` with the inverse change, with the same busy state and rollback. Each undo and redo is announced through the grid's polite region (`undoneLabel`, `redoneLabel`). New type `CellTarget<T>` (`{ row, column }`), which `CellError<T>` now extends.
- 532a1e8: Add `DialogHost` and `getDialogs()`: `await dialogs.confirm(…)`, `.prompt(…)` and `.alert(…)` open the library's dialogs from code, one at a time, and resolve with the answer. An `AbortSignal` closes a request as cancelled. `Dialog`, `ConfirmDialog` and `PromptDialog` gain `finalFocus`, the element to focus on close.
- 330879b: `ListDetailLayout`: a `resizable` divider. From `expandAt` up the border between the panes becomes `Splitter`'s window-splitter handle (a focusable `separator` named by `handleLabel`, default "Resize list", that controls the list region), moved by the arrow keys, Home / End or a drag. `listSize` (the list's width in percent of the layout) is bindable and clamped to `minListSize` / `maxListSize` (15 / 60); until it is set the list keeps its `listWidth` token. `onListResize` reports each settled size. `Splitter` now draws the same shared handle.
- c58b512: New `ListGroup` and `ListRow` (`data`): an inset, rounded group of rows under a heading for settings screens, and one general-purpose row with leading content, overline / headline / supporting text and trailing content. A row with `href` is one link and with `onclick` one button, named by its headline and trailing value; any other row is a control row whose `trailing` snippet gets `labelledBy` / `describedBy` so its switch or select is named after the row. `LinkListItem` is now built on `ListRow`, with its props unchanged.
- e3ab0d1: `Table` / `DataGrid`: select-all's second step. Once every row on the page is selected and there are more rows than the page, the selection toolbar offers "Select all <n>" (`selectAllTotalLabel`); taking it makes the count read "All <n> selected" (`allSelectedLabel`) beside a "Clear selection" button (`clearSelectionLabel`), which takes focus. `DataGrid` wires it up itself and selects every filtered row on every page; `Table` takes `selectAllTotal` and `onSelectAllTotal` for a paged caller.
- 26046a3: New `Splitter` in `layout`: two panes, side by side or stacked, with an APG window-splitter handle between them (a focusable `role="separator"` named by `handleLabel`, with its value range and `aria-controls`). Drag it, or use the arrow keys (mirrored under RTL), Home and End; with `collapsible`, Enter collapses the leading pane and restores it. `size` (percent of the leading pane) is bindable and clamped to `minSize`/`maxSize`, and `onCommit` reports each settled size once per key press or drag. Nest one in a pane for three-way layouts. No new dependency.
- 9c1a899: `Toaster`: a toast can carry one action ("Bed deleted · Undo"). `getToaster().add({ title, action: { label: 'Undo', onAction } })` renders a button that runs `onAction(signal)` and dismisses the toast once it settles; while it is pending the button is busy, and a rejection keeps the toast, sticky and in the error tone, with `formatActionError(error)` in place of its description. A toast with an action lives `actionDurationMs` (default 10 s) and its text includes a visually hidden `actionHint` ("Undo available"). Every toast's timer now pauses while the pointer is over it, focus is inside it or the page is hidden. New `ToasterApi.result(id)` resolves with how a toast ended (`'action'`, `'dismissed'` or `'timeout'`), and new types `ToastAction` and `ToastOutcome`.

### Patch Changes

- dfaf918: `BottomSheet`: a drag on the grabber now rests where the pointer was released, not where the last `pointermove` left it, so a quick drag that ends before any move is dispatched still lands on the right detent.
- f335320: Tidy doc comments: drop issue references and update guide links to their new locations.

## 0.4.0

### Minor Changes

- 4f209db: **Breaking (`/entity-form`):** `EntityForm` now renders `@thomasfosterau/effect-forms-svelte` 0.4 definitions, and the optional peer moves from `^0.3.1` to `^0.4.0`. effect-forms-svelte 0.4 addresses fields by typed focus instead of string path, so no 0.3 release fits. A consumer of `/entity-form` must:

  - upgrade `@thomasfosterau/effect-forms-svelte` to `^0.4.0`;
  - install that release's new required peer, `@thomasfosterau/effect-ext` `^0.1.0 || ^0.2.0` (its 0.3 line is outside the form library's range);
  - run Node 22.18 or later, which effect-forms-svelte 0.4 requires.

  Consumers that never import `/entity-form` are unaffected. The `svelte` (`^5.40.0`) and `effect` (`^4.0.0`) peer ranges are unchanged.

  `EntityForm`'s props are unchanged, but two of their types follow the form library:

  - `enhance` receives a 0.4 `FormStore` over the definition's all-string input record (`Readonly<Record<string, string | undefined>>`), validated by the mode's `createInput` / `updateInput`. It must return that store's `FormProps`. A custom `enhance` that reads the store uses the 0.4 names: `isPosted` / `isValid` for `posted` / `valid`, `formErrors` for the root messages, and a focus (`form.root.key('title')`) for `errorsAt` / `get` / `set`. `/kit`'s `enhanceForm` can be passed directly.
  - `fieldProps[key]` is typed as the form library's `WidgetOwnProps`: a widget's own props, partial, without the renderer-owned bridge keys. As before, `name`, `value`, `onChange` and `errors` given there are overridden by the bridge.

  What `EntityForm` renders is unchanged: the controls, their names and ids, the error summary and the save bar.

## 0.3.0

### Minor Changes

- 9f53870: Add `Avatar`, a picture of a person or entity with an initials or icon fallback while it loads and when it fails (named once as an `img`, or decorative without a `name`, with presence in words), and `AvatarGroup`, overlapping avatars named as a group with a "+N" count. `tones.ts` gains `AvatarShape`, `avatarSize` and `avatarShape`; the `ui` family exports `initialsOf`.
- 7aa2738: feat(layout): `BackToTop`, a "Back to top" link that appears once the reader has scrolled past `threshold`, scrolls back to the top (instantly under `prefers-reduced-motion`) and moves focus to the target (`Main` by default), so the next Tab continues from the top. `inline` (sticky at the end of the content) or `floating` (a fixed corner button, offset by `--back-to-top-offset`). `SkipLink`'s focus handling now lives in a shared internal helper.
- 86bacc2: Add `BottomNav` and `BottomNavItem`, the phone's primary navigation on daisyUI's `dock`: a named navigation landmark of links, each an icon over its label, the current one `aria-current="page"` from the components context, with an optional badge named in words. While fixed it sets `--bottom-nav-height` on the document root for the page's padding. `tones.ts` gains `dockSize`.
- cb3f67b: Add `ByteSize` and `formatBytes` (`formatting`): a byte count in the largest sensible unit, SI (`'file'`, base 1000) or IEC (`'memory'`, base 1024), locale-formatted, with the short unit read in full by screen readers. `FileInput`'s default `tooLargeMessage` now names the limit ("That file is too large. The limit is 4.2 MB.").
- ef9e721: `Card` takes `as="form" | "li" | "dl"` (with the `<form>` attributes typed for `as="form"`, and the `actions` row inside the form) and a `shadow` opt-out. `Badge` takes `tone="none"`, daisyUI's bare, toneless badge, which stays legible as an outline on a dark theme.
- b54bc28: `ChatBubble` takes `grouped`: a later message in a burst from one author keeps its header for the article's accessible name but hides it visually (`sr-only`), and no longer shows the repeated avatar (its space is kept so bubbles align).
- 39fd56a: `Checkbox` takes a bindable `indeterminate` (the platform's mixed state; a click settles it to checked), and `CheckboxGroup` takes `selectAll` / `selectAllLabel`: a parent checkbox that is ticked, mixed or clear from the enabled options, ticks or clears them all, never changes a disabled option and is never submitted.
- 79bca1b: Add `CopyButton`, which copies a value to the clipboard with a constant accessible name and announces the outcome in a polite status, and `CodeBlock`, code on daisyUI's `mockup-code` with optional line prefixes, highlighted lines, a caption and a copy action that copies the raw code. `CodeBlock` ships no highlighter; pass highlighted markup as `children`.
- f7555c3: `DataGrid` takes `editing="cell" | "batch"`: the table becomes an APG Grid with one Tab stop and arrow-key navigation, and columns marked `editable` are edited in place with the library's own `TextInput`, `NumberField`, `Select`, `DateField` and `Checkbox` (or a snippet). Edits are validated (`validate`, `parse`, `format`), cells in error are marked and summarised in a polite live region, `'cell'` saves each commit through `onCellCommit(change, signal)` with busy state and rollback on rejection, and `'batch'` collects them in a bindable `changes`. `TableColumn` gains `editable`, `editor`, `editValue`, `options`, `validate`, `parse` and `format`; `data` exports the types `TableEditing`, `CellChange`, `CellEditor`, `CellEditorContext` and `CellError`. A non-editing `DataGrid` and `Table` are unchanged.
- 997267f: An editing `DataGrid` takes `virtual` (with `rowHeight` and `viewportHeight`): instead of paging, the whole sorted, filtered result is one scrolling grid whose body is windowed with `VirtualList`'s windowing, so a 5,000-row import keeps only the rows in view in the DOM. `aria-rowcount` and `aria-rowindex` still count the whole result; arrow, Page Up / Page Down and Ctrl+Home / Ctrl+End navigation and the error summary's buttons scroll their row into the window before focusing it; and the row holding focus, an open editor included, stays mounted while scrolled away. Paging stays the default. `VirtualList` now builds its window from the same shared layout function, with no change in output.
- 3b25d65: Add `ElapsedTime` (`formatting`): the time since an instant, counting up every second ("12:04", "3 min") with `Countdown`'s live-region policy, frozen by `stoppedAt` and resumable through `accumulated`.
- 75ab32f: `effect` (`^4.0.0`) is now an optional peer of `@thomasfosterau/components`, reached only from the `/entity-form` entry: `EntityForm` uses `effect/Option`, `effect/Predicate` and `effect/Record` internally. A consumer of `/entity-form` already installs `effect` for `@thomasfosterau/effect-forms-svelte`, whose peer range is the same; a consumer that never imports the entry installs nothing new.
- f1879e3: Add `ErrorSummary` (`forms`): the GOV.UK error summary, a focused "There is a problem" alert listing every field error as a link that focuses the field and scrolls its label into view, with the `fieldId(formId, name)` and `errorSummaryItems` helpers it shares with the form. `EntityForm` gains an `errorSummary` option that renders one from its validation result.
- 3eb8680: Add `ExpandableText` (`ui`): long text clamped to `lines` lines with a "Show more" / "Show less" toggle that appears only when the text overflows at the current width, keeping the full text readable by assistive technology. Adds the `ClampLines` type and `lineClamp` class table.
- 354da77: `ItemList` feed mode and `VirtualList` `semantics="feed"` take the APG Feed pattern's optional keys: Ctrl+End moves focus to the first focusable element after the feed and Ctrl+Home to the last one before it, found from the feed's own place in the document, so a windowed feed escapes without its far rows rendered.
- d430bea: Add `IconButton`, an icon-only button or link whose required `label` is its accessible name and its tooltip, with a 24×24 minimum target, and `IconLabel`, an icon beside a title that stays real text in every style (`title-and-icon`, `icon-only`, `title-only`). `Alert`'s dismiss, `Dialog`'s close, `SearchInput`'s clear and `Navbar`'s menu toggle now share the same icon-only naming rule (their accessible names are unchanged; the name is now the control's `aria-label`), through a tooltip-free core, so none of them loads the tooltip.
- a8e5d40: Add `Indicator` (a mark on a corner or edge of an element, over daisyUI's `indicator`) and `StatusDot` (daisyUI's `status` dot with a required text `label`, so a state is never colour alone), with the `IndicatorPlacement` type and the `indicatorPlacement`, `statusTone` and `statusSize` class tables.
- 7bcf07d: Add `ListDetailLayout`, a list and the selected item's detail side by side on wide screens and one at a time (chosen by the route's `showDetail`, with a Back link) on compact ones, moving focus with a compact navigation; and `SupportingPane`, a main pane with an inspector that is a `complementary` column on wide screens and a `Drawer` on narrow ones.
- bbfa889: Add `Listbox`, an always-visible list to choose one or several options from as a form field: the WAI-ARIA APG listbox, one tab stop named through `FormField`'s `labelId`, with `aria-activedescendant` focus, typeahead, grouped options, the recommended multi-select keyboard and pointer model (Space, Shift ranges, Ctrl/⌘+A, modifier clicks) or a touch-first `toggle` model, and one hidden input per selected value.
- 0ca5f78: Add the `MaskShape` type and `maskShape` class table (daisyUI's `mask` shapes), and widen `Avatar`'s `shape` to take them: the mask goes on the inner picture frame, never on the named element or anything focusable. An `Image` takes a mask through `class={maskShape.hexagon}`.
- dd816c5: Add `Carousel` (`media`): an APG carousel over daisyUI's `carousel` and CSS scroll-snap, with Previous / Next, slide pickers, a bindable `index`, and optional auto-rotation that keyboard focus stops, hover pauses and `prefers-reduced-motion` never starts. Also adds the `CarouselAlign` type and `carouselAlign` class table.
- bcf17cb: Add `MenuGroup`, a labelled run of menu items (a `role="group"` in a `DropdownMenu` or `ContextMenu`, a titled sub-list in a navigation `Menu`). `MenuItem` takes `hotkey` (a trailing `HotkeyBadge`, announced through `aria-keyshortcuts` rather than joining the item's name) and `tone="error"` for a destructive item. The hotkeys family exports `ariaKeyShortcuts(trigger)`.
- 358def9: `Sidebar` and `BottomNav` take `destinations` (a `readonly NavDestination[]`, plus `badgeLabel`), so an app without `AppShell` declares its destinations once. `BottomNav` leaves out `compact: false`; `children` still work and render after the destinations. `children` is now optional on both. `AppShell` builds its sidebar and bottom bar through the same props.
- 02c9a15: Add `NavigationRail`, the medium-width primary navigation: an ~80px column of icon-over-label links in a named navigation landmark, the current one `aria-current="page"` with its `currentIcon` in an indicator pill, optional `header`/`footer` slots, `labels="current"` (hidden labels stay the links' names and show in a tooltip), and badges named in words. Add the shared `NavDestination` type. `AppShell` gains an adaptive mode: given `destinations`, it renders a `BottomNav` below `breakpoints.medium`, a `NavigationRail` up to `breakpoints.expanded` and a `Sidebar` (the `sidebar` snippet, or one built from the destinations) above it, switched by CSS with exactly one navigation landmark at any width; `sidebar` is optional in that mode, and `label`, `brand`, `account`, `breakpoints` and `badgeLabel` are new props. `BottomNavItem` gains `currentIcon`.
- 4ae400f: Add `PromptDialog`, a modal that asks for one short value (rename, a new name, type-to-confirm): focus starts in the field with its value selected, Enter submits, Confirm stays disabled while the value is invalid or a (sync or async, debounced) `validate` is pending, a rejection shows under the field, and closing aborts the work in flight. Callback mode (`onConfirm(value, signal)`) or a progressive-enhancement POST (`form`). `Dialog` takes `initialFocus`, to focus an element other than the first focusable one on open.
- ee91c53: Add `SaveBar`, a sticky "Unsaved changes" bar with Discard and Save that appears once a form is dirty (a polite status announces it once, and "Saved" when it goes), and `createLeaveGuard` with `LeaveGuardDialog`, which asks before the reader leaves a dirty page: `beforeunload` is registered only while dirty (so clean pages keep the back/forward cache) and an in-app link goes through `confirmLeave()` in the app's `beforeNavigate`. `EntityForm` gains `saveBar`, `saveBarProps` and a `dirty` output.
- 97ca323: `Select` takes `clearable`, which keeps its placeholder selectable so an optional value can be cleared back to `''`. `ConfirmButton` gains a form mode: given `formAction`, its confirm step is a real `<form method="post">` inside a `<details>`, so the confirmation works with scripts off (`formMethod`, and `formFields` for hidden inputs); `action` becomes optional.
- 3c3e3dd: Add `SkipLink` (`layout`): "Skip to main content", the first Tab stop on every page, hidden until focused and moving focus into its target (or several named targets). `Main` now takes `id="main-content"` by default when it renders a `<main>`, so `<SkipLink />` needs no wiring.
- 0791dc5: Add `SortableList`, a controlled list the reader puts in order: drag a row by its handle (Pointer Events, touch included, with edge auto-scroll), pick it up and move it by keyboard (Space/Enter, arrows, Home/End, Escape to cancel, focus kept on the handle), or use each row's Move up / Move down / Move to top / Move to bottom menu. Every step is announced in a polite live region; `items` is bindable and `onReorder(from, to)` may return a promise whose rejection undoes the move. `data` also exports `move(items, from, to)` and `defaultSortableAnnouncements`.
- 3c5fead: Add `Swap` (`ui`): daisyUI's `swap` as a display-only face swap driven by an `active` prop (`aria-hidden`, no input, role or name), with the `SwapEffect` type and `swapEffect` table. `ThemeToggle` now draws its sun / moon with it, and its label shows a focus ring while the switch has keyboard focus.
- 10559d3: `Table` and `DataGrid` take `rowAttributes(row)` for a body row's own `class` and `id`, and a `TableColumn` takes `headerClass` for its header cell only. Activatable rows (`onSelect`) keep their hover tint, which the spread `class` used to replace. `Pagination` takes `chevrons={false}`, `unavailableArms="omit"`, and an optional `total` with `hasMore` for a listing that only knows whether there is more.
- 71fee82: `Table` and `DataGrid` gain row selection and reader-hideable columns. `selection="multiple"` adds a native checkbox per row and a tri-state select-all over the rows in hand; `selection="single"` a radio per row. `selected` is a bindable `Set` of row keys, kept across sorting, filtering and paging, and `bulkActions` renders into a `role="toolbar"` named by the live "N selected" count while anything is selected. `hiddenColumns` (bindable) removes columns' cells, `columnMenu` offers them in a "Columns" menu of checkbox items, and `TableColumn` takes `hideable` and `defaultHidden`; the first column is never hidden. Selection never triggers `onSelect`'s row activation. The `data` family exports `TableSelection`, `TableBulkActions`, `pageSelectionState`, `withKeys`, `isColumnHideable` and `defaultHiddenColumns`.
- f928c70: `TextInput` takes `prefix` / `suffix` (non-editable text read as part of the field's description, never its value) and `leading` / `trailing` snippets, which put the input in daisyUI's composite `input` wrapper (the wrapper then takes `class`); `TextInput` and `Textarea` take `showCount` (with `maxlength`), `countLabel`, `countWarnAt` and `remainingLabel` for a "42 / 280" counter announced politely as the limit nears; `Textarea` takes `autoGrow` with `minRows` / `maxRows`. `SearchInput` is now built on `TextInput`. `TextInput` no longer accepts the RDFa `prefix` attribute, whose name `prefix` now takes.
- 3f0a379: `TreeView` reports a failed `loadChildren`: `onLoadError(node, error)` tells the caller, and `loadErrorLabel(node)` (default "Could not load <label>") is announced in a polite status region. An abort reports nothing; expanding the node again still retries.
- db4c330: `TreeView` multiple selection takes the APG tree's optional range keys, as `Listbox` does: Shift+Space selects from the node last toggled to the focused one, and Ctrl/⌘+Shift+Home/End selects from the focused node to the first / last and moves there. Disabled nodes are never selected by a range.
- 9462b18: Add `TreeView`, an ARIA `tree` widget (the APG Tree View pattern) for a hierarchy the reader navigates and selects from: one Tab stop with roving focus, arrow keys to move, expand and collapse, Home/End, typeahead, `*` to expand siblings, and `'none'`, `'single'` or `'multiple'` selection, with `expanded` and `selected` bindable as `SvelteSet`s of ids. Children can load on first expand through `loadChildren(node, signal)`, with `aria-busy` while they load. `data` also exports the `TreeNode` model and the pure navigation functions behind it. `TreeList`'s documentation now says when to use which.
- 844c76f: Add `VirtualList`, which renders only the visible window of a long list (fixed or measured rows, an element or window scroller, `onEndReached` for loading more, and a bindable `api` with `scrollToIndex` / `scrollToKey`), with every rendered row stating `aria-posinset` / `aria-setsize`, `aria-hidden` spacers, the focused row kept mounted until focus leaves it, and a `feed` mode matching `ItemList`'s. `ItemList`'s feed mode now moves focus between articles with Page Down / Page Up, and `ItemList` takes `lazyRender` (`content-visibility: auto`, sized by `estimateSize`) for lists of a few hundred rows.

### Patch Changes

- 6db0d60: `Carousel` reads the slide in view from the strip's scroll position when its `IntersectionObserver` fires, so a late batch describing an earlier position (the initial "first slide in view" landing after a Next press had already scrolled) no longer pulls the bound `index` back.
- 68e2369: Ship `CHANGELOG.md` in the published tarball, so the release notes can be read from `node_modules`.
- 3db54ca: Doc comments now carry the ARIA and keyboard detail that used to live only in the README: `Dialog`, `Drawer`, `Toggle`, `ToggleButton`, `DatePicker`, `PromptDialog`, `PopoverTip`, `Citation`, `MessageThread`, `InfoboxImage`, `InfoboxRow`, `EntityForm`, `serializeJsonLd`, and `@defaultValue` on `Section`'s `empty`, `Image`'s `eager` and `Chart`'s `showTable`.
- a38ca26: The optional `@thomasfosterau/effect-forms-svelte` peer is published as `^0.3.1` from `catalogs.peers`, no longer copied from the workspace's dev pin, so a dev-dependency bump cannot narrow the range consumers are promised (it would otherwise have published as `^0.3.2`).

## 0.2.0

### Minor Changes

- b160b83: `VectorCanvas` handles keys. When `interactive`, its `<svg>` is one Tab stop with a focus-visible outline. Every keydown and keyup goes to the new `onkey` prop first; a key the caller doesn't claim (with `preventDefault`) falls through to the canvas's own: arrows pan with the `pan` tool (Shift pans further), and `+` / `=` / `-` zoom about the centre. Also new: `activedescendant`, `describedby`, an `overlay` snippet drawn above the elements, and `onfocuschange`. The native `onkeydown` / `onkeyup` / `onfocus` / `onblur` attributes are no longer accepted through the spread (the surface couldn't take focus before, so they never fired); use `onkey` and `onfocuschange`.
- f76d83f: `Combobox` can act as a search box, and the hotkeys family gets its own entry point.

  - `postedValue: 'id' | 'query'` (default `'id'`). With `'query'`, `name` goes on the visible input, so a plain GET form posts the typed text with or without JavaScript, and Enter submits the form unless the reader arrowed to a suggestion.
  - New props: `inputClass` (extra classes on the input, merged last), `initialQuery` (seeds the input text), `onQueryChange` (every keystroke), `onSelect` (the committed item), `hideLabel` (an `sr-only` label) and `portal` (default `true`; `false` keeps the listbox inside the component).
  - The root `<div>` now spreads the remaining native attributes, such as `data-testid`.
  - New `@thomasfosterau/components/hotkeys` export, so `HotkeyHelpDialog` can be imported lazily. The root barrel still re-exports the family.

- 9ced607: New `ContextMenu`, on its own entry `@thomasfosterau/components/context-menu`: a menu at the pointer on right-click, long-press, or Shift+F10 / the Menu key on the focused region, on bits-ui's `ContextMenu`. It takes the same `MenuItem` / `MenuSeparator` children as `DropdownMenu`.

  New menu children for both `DropdownMenu` and `ContextMenu`, exported from the barrel: `MenuCheckboxItem` (`role="menuitemcheckbox"`), `MenuRadioGroup` / `MenuRadioItem` (`role="menuitemradio"`) and `MenuSub` (a submenu). Like `MenuItem`, they import nothing from bits-ui: the enclosing menu lends them its parts through context, so a navigation-only page still loads no menu runtime.

  `MenuMode` gains `'context'`: `getMenuMode()` reports it inside a `ContextMenu`.

- ce08e97: Add `ChatBubble` and `MessageThread` (data family). A thread is a region named by `label` around an ordered list; `live` makes it a polite log. Each message is an article named by its author and time ("Ada Lovelace, 3 minutes ago"), with a `<time datetime>`, a decorative avatar, a status footer and a `tone` from the new `chatBubbleTone` table.
- 5da5d9e: New `@thomasfosterau/components/dates` entry with `Calendar` and `RangeCalendar`, inline month grids on bits-ui for one date or a start–end range.

  - Both take a `DateValue` from `@internationalized/date`. The entry re-exports `parseDate` and the `DateValue` type, so a caller converts at the edge: `parseDate('2026-10-23')` in, `value.toString()` out.
  - Props: `minValue` / `maxValue`, `isDateDisabled`, `isDateUnavailable` (struck through as well as `aria-disabled`), `numberOfMonths`, `weekStartsOn`, `fixedWeeks`, `locales` (falls back to the context), a bindable `month` in view, `calendarLabel` / `previousLabel` / `nextLabel`, `disabled`, `readonly`, a `day` decoration snippet, and the `FieldControl` props. Inside a `FormField`, the calendar is labelled by the field's label.
  - `RangeCalendar` adds `minDays`, `maxDays` and `excludeDisabled`.
  - Neither is in the root barrel, so the date maths load only where they are imported.

- d1ec8d4: Add `DateField` and `TimeField` to `@thomasfosterau/components/dates`: segmented date and time entry on bits-ui, named by the `FormField` label through `labelId`, ordered by the locale, with a forced 12/24-hour clock option and native form submission of the ISO value. The entry also re-exports `parseTime`, `Time` and the `TimeValue` type.
- fc2aca9: Add `DatePicker` and `DateRangePicker` to `@thomasfosterau/components/dates`: the segmented date field plus an icon-only "Choose date" button that opens the calendar in a dialog popover. Picking closes it and returns focus to the button. The range picker's two halves are named groups inside one labelled group, with `minDays` / `maxDays` and per-end form names.
- bbbd37f: `DescriptionList` gains a `bare` variant: the `<dl>` takes only the caller's `class` and every `DescriptionRow`'s `<dt>`/`<dd>` is a direct child of it, so a consumer-owned grid (`grid-cols-[auto_1fr]`, say) can hold `DescriptionRow`s beside its own `<dt>`/`<dd>` pairs without a wrapper breaking its columns. `DescriptionListStyle['variant']` widens to include `'bare'`.
- 1db2d3d: Add `Drawer` (feedback family) and `AppShell` (layout family).

  - `Drawer` is a modal panel at an edge (`start` / `end` / `top` / `bottom`). It shares `Dialog`'s internal body, so focus, dismissal and labelling are one implementation. The new `drawerSide`, `drawerWidth` and `drawerHeight` tables are in `feedback/sizes.ts`.
  - `AppShell` shows the sidebar as a standing column from `lg` up and in a navigation drawer below it, keeping a single `navigation` landmark.

- 021f9e7: `EntityForm` (`./entity-form`) takes a `messages` prop: form-level messages from outside its store, such as a SvelteKit action's `fail(500, { message })` that carries no form state (`messages={page.form?.message ? [page.form.message] : undefined}`). They render in the same `FormErrors` block as the store's root errors, after them, one `role="alert"` each.
- 1de9ef8: Add `Steps` (feedback family): the stages of a multi-step flow as daisyUI `steps`, with each step's state read as text, an `aria-hidden` marker, `aria-current="step"` on the current step and an optional link per step. Adds the `stepTone` and `stepsOrientation` class tables.
- 0e6558e: **Breaking:** `FieldControl` has a required `labelId`, the id of the `FormField`'s visible `<label>` (now rendered with that id). A control `<label for>` cannot name — a `role="slider"` thumb, a `group` / `radiogroup` root, a segmented date group — points `aria-labelledby` at it, and `FormField` forwards a click on its label to such a control (the control itself if focusable, else its first focusable descendant). Code that builds a `FieldControl` by hand must now supply `labelId`.

  Every labelable field primitive (`TextInput`, `Textarea`, `DateInput`, `Select`, `Checkbox`, `Toggle`, `FileInput`, `ImageInput`, `VideoInput`, `Combobox`, `PinInput`) accepts and drops `labelId`, so spreading a `FieldControl` never leaks it as an attribute. `Fieldset` gives its `<legend>` an id and hands its `children` snippet a new `FieldsetControl` (`{ labelId }`).

  `Slider` inside a `FormField` is now named by the field's label through `{...control}` alone, with no `label` repeated, and a click on the label focuses its first thumb.

- fcd0f37: New `Dropzone` field (`fields`): choose one or many files by dropping them on a target or through a "Choose files" button. The chosen files are listed with name, size and an optional thumbnail, each with a remove button. `files` binds a `File[]`. Like `FileInput`, it never uploads.

  - `accept`, `maxBytes` and `maxFiles` are checked on drops as well as picks. Rejections are explained in one alert and reported to `onSelect(accepted, rejected)` as `FileRejection`s, a type now exported from `fields`.
  - A visually hidden native `<input type="file">` is kept in sync with the list, so a plain form POST sends exactly the listed files under `name`.
  - The choose button carries the `FieldControl` id, so `FormField`'s label names it. After a removal, focus moves to the neighbouring remove button. A polite live region announces the selection count.
  - Image thumbnails use object URLs, which are revoked when a file is removed or the component is destroyed.

  `FileInput`'s size check now comes from a shared internal `file-validation.ts`, with no change in behaviour.

- a2778bc: New `MultiSelect` field (`fields`): several choices from a longer known list in a compact trigger that summarises them ("Full sun, Well-drained, +1"), on bits-ui's `Select` with `type="multiple"`.

  - `values` binds a `string[]`, always kept in option order; `options` takes the same `FieldOption | string` shape as `Select`.
  - `maxShown` (default 2) and `formatOverflow` shape the summary; `placeholder`, `portal`, `size`, an `option` snippet for a richer option body, and the `FieldControl` props on the trigger.
  - The listbox is `aria-multiselectable` and stays open while options are toggled; disabled options carry `aria-disabled`; `name` posts one hidden input per value.

- 12d015e: New `NumberField` field (`fields`): an exact number shown through `Intl.NumberFormat` (units, percent, currency, grouping) in the context's locale and parsed back in the same locale, with − / + stepper buttons — the APG spinbutton.

  - `value` is a `number | undefined`; typed text is parsed on blur or Enter (`"1.234,5"` in `de-DE` is `1234.5`), clamped to `min` / `max`, rounded to the step's or the format's precision, and passed to `onCommit`. Unparseable text reverts; an empty field is `undefined`.
  - `role="spinbutton"` with `aria-valuenow`, `aria-valuemin` / `aria-valuemax` and the formatted `aria-valuetext`; Arrow Up / Down ± `step`, Page Up / Down ± `largeStep`, Home / End to the bounds. The − / + buttons (`decrementLabel`, `incrementLabel`) stay out of the tab order, are disabled at the bounds and auto-repeat while held. No scroll-wheel handling.
  - `name` posts the raw number through a hidden input, never the formatted text.
  - The − / + buttons are sized from the shared `inputButtonSize` table.

- 1d66b79: New `PasswordInput` field (`fields`): a password field with a "Show password" toggle and an explicit `purpose` that sets `autocomplete` to `current-password` or `new-password`, so a password manager fills a sign-in form and offers to generate on a sign-up one.

  - The toggle is a real `type="button"` (it never submits the form) with a constant accessible name, `showLabel`, and an `aria-pressed` state; it `aria-controls` the input, keeps focus, and keeps the input's selection across the type flip.
  - `revealed` is bindable; `revealable={false}` drops the toggle; the field hides again when its form submits.
  - `...rest` (`name`, `minlength`, `aria-*`, `data-*`) lands on the inner input, `class` on the wrapper, `inputClass` on the input.
  - New `inputButtonSize` class table in `fields/field-types.ts`, for a button inside an `input` composite.

- 3f71b80: New `PinInput` field (`fields`): a fixed-length code — a sign-in code, a TOTP, an invite code — typed one character per visible cell into ONE real input, on bits-ui's `PinInput`, so paste, SMS autofill (`autocomplete="one-time-code"`), password managers and form posting treat it as one field.

  - `length` (default 6), `charset` (`'numeric'` | `'alphanumeric'`, setting `inputmode` and the input's pattern), `masked` (bullets in the cells), `onComplete(code)`, `pasteTransformer` (default strips whitespace and hyphens, so "123 456" pastes as "123456"), `size`, and the `FieldControl` props on the real input.
  - The cells are `aria-hidden` presentation; `FormField`'s label names the input.
  - New `pinCellSize` class table in `fields/field-types.ts`.

- 088ea40: New `Rating` field: a star score out of `max` on bits-ui's `RatingGroup` (one Tab stop, `role="slider"`, arrows / Home / End / digit keys, optional half steps, posts under `name`, wired through `FieldControl`), plus a `readonly` display that renders a `role="img"` named "4.5 out of 5" with nothing focusable. New `ratingSize` table.
- 63b3124: New `Slider` field (`fields`): a number, or a `[low, high]` range, picked from a bounded, stepped scale on bits-ui's `Slider`, in daisyUI `range` colours and sizes.

  - `type="single"` binds a `number`; `type="multiple"` binds a `number[]` (default `[min, max]`), one thumb per entry, and the thumbs cannot cross.
  - `formatValue` (default `Intl.NumberFormat(locales)`) sets each thumb's `aria-valuetext` and the visible readout (`showValue`, default on); `ticks`, `orientation`, array `step` snap points, `tone`, `size`.
  - Arrow keys step, Page Up / Page Down jump a tenth of the scale, Home / End go to the ends; `onCommit` fires once per finished interaction.
  - Named by `aria-labelledby={labelId}` (each range thumb adds its own `thumbLabels` entry) or, outside a `FormField`, by `label`; `name` posts one hidden input per thumb.
  - New class tables `rangeTone` (`ui/tones.ts`) and `rangeSize` (`fields/field-types.ts`).

- 5ad51fa: New `TagsInput` field (`fields`): an open-ended list of short strings the reader types (tags, aliases, keywords), each a removable chip, with optional suggestions.

  - Enter or a delimiter (default `,`) commits the text; a paste of "a, b, c" makes three tags; Backspace in an empty input focuses the last tag and a second Backspace removes it; Arrow Left / Right move between the tags and the input; focus is never lost after a removal.
  - `values` binds a `string[]`; `normalise`, `allowDuplicates` (case-insensitive refusal by default), `max` (the input disables at the cap), `name` (one hidden input per tag), `required` (at least one committed tag; `requiredMessage` is the validation message).
  - Suggestions from a static `suggestions` list or a debounced, latest-wins `onSearch` turn the input into bits-ui's combobox.
  - `removeLabel`, `addedMessage` and `removedMessage` take the tag, so an i18n app passes its own formatters; adds and removes are announced in a polite live region.

  `Combobox`'s debounced, latest-wins search moved into a shared internal helper, with no change in behaviour.

- 0741231: Add `Duration` and `Countdown` (formatting family), with `formatDuration`, `durationFromMilliseconds`, `toIsoDuration` and the `DurationValue` type.

  - `Duration` renders a localised length of time in a `<time>` whose `datetime` is the ISO 8601 duration. It uses `Intl.DurationFormat`, with a localised fallback.
  - `Countdown` is a `role="timer"` that ticks in daisyUI's digits. It reads out coarsely (whole minutes, then hours) and announces zero once.

- 38f0c1c: `Infobox` and `InfoboxHeader` take a `headingLevel` prop (`2`–`6`, default `3`). The `h3` default still keeps a box beside prose out of the page outline; raise it when the box is a section of the page in its own right. Only the tag changes.
- 42acc6a: Add `Hero` (layout family): a landing-page banner that renders a `<section>` named by its level-1 headline, with optional description, a `role="group"` call-to-action row, a figure beside the copy, and a decorative background image under a readability overlay.
- 6e647d0: Add the layout primitives `VStack`, `HStack`, `Cluster`, `Grid`, `Spacer` and `Fits` (layout family), and the spacing scale they share (`layout/space.ts`: `Gap`, `MinItem`, `FitsBreakpoint` and their literal class tables). `Grid` sizes columns by minimum item width. `Fits` shows the first of several layouts that fits its container, through CSS container queries. A `ul` / `ol` stack restores `role="list"`.
- 8017613: **Breaking:** `Menu`'s dropdown mode moves to a new `DropdownMenu` component, so a page that only navigates (`Sidebar`, `Menu`, `MenuItem`, `MenuSeparator`) no longer pulls bits-ui's `DropdownMenu` into its bundle (about 30 KB gzip on every page, #129).

  - `<Menu mode="dropdown" label …>` becomes `<DropdownMenu label …>`, with the same `open`, `side`, `align`, `class` and `trigger` props and the same `MenuItem` / `MenuSeparator` children. Its roles, accessible name and keyboard behaviour are unchanged.
  - `Menu` drops the `mode`, `open`, `side`, `align` and `trigger` props: it is the navigation list only.
  - `setMenuMode` is removed. `getMenuMode()` still reports `'dropdown'` inside a `DropdownMenu` and `'nav'` elsewhere.

- 123af69: `Table` row headers and `Pagination` page-number formatting.

  - `TableColumn` takes `rowHeader?: boolean`: that column's body cells render as `<th scope="row">`, so a screen reader moving down another column announces the row's name with each cell. `DataGrid` passes it through, because it shares the column spec.
  - `Pagination` (and `PaginationFooter`) take `formatPage?: (page) => string` for the visible page digits, e.g. `(page) => new Intl.NumberFormat('en-AU').format(page)` for "1,000". Page numbers stay bare by default; `pageLabel` is still the accessible name.

- 7343c77: Add `Accordion` and `AccordionItem` (ui family): a stack of headed, collapsible sections on bits-ui `Accordion`, with `type="single"` (optionally `required`) or `type="multiple"`, a bindable `value`, native `<h{headingLevel}>` headers, `aria-controls`-wired `region` panels, and closed panels kept reachable by find-in-page. `Disclosure` now types and documents `name` (it extends `HTMLDetailsAttributes`), for exclusive native groups.
- 1f00aaa: New `Divider` (`ui`): a horizontal or vertical rule in daisyUI's `divider` styles, optionally with a short label ("or") placed by `align`, and a `tone`.

  - Unlabelled, it is a `role="separator"`; vertical rules add `aria-orientation="vertical"`.
  - Labelled, it is `role="none"`, so the label reads in the page's flow. A separator would make its children presentational and hide the label.
  - `decorative` is `aria-hidden`.

  New `DividerAlign` type and `dividerTone` / `dividerAlign` / `dividerOrientation` tables in `ui/tones.ts`. The orientation table hides daisyUI's inverted naming: `divider-horizontal` draws a vertical rule.

- fcacde9: New `Spinner` (`ui`): an indeterminate loading indicator in any of daisyUI's `loading` shapes (`variant`), with `size` and `tone`. By default it is a `role="status"` named by `label` (default `'Loading'`); `showLabel` prints the label as well, and `decorative` renders the shape alone, `aria-hidden`. New `SpinnerVariant` type and `loadingVariant` / `loadingSize` tables in `ui/tones.ts`. `Button` (`loading`) and `SearchInput` (`pending`) now draw their spinner with `<Spinner decorative>`, with no change in behaviour.
- 7df9874: Add `Stack` (ui family): overlapping cards or images on daisyUI `stack`, top item first. Every item behind the top one is `inert` and `aria-hidden`, and the depth is read as text ("3 items", or `count`). Adds the `stackDirection` class table.
- e37a373: Add `ToggleButton` and `ToggleGroup` (ui family) on bits-ui `Toggle` / `ToggleGroup`. `ToggleButton` is an `aria-pressed` button with an optional `pressedIcon` and a type-enforced `label` when icon-only. `ToggleGroup` is a segmented control (`type="single"`: a radiogroup where arrows move and select, with `required` to keep one selected) or a set of independent toggles (`type="multiple"`), with `labelId` for `FormField`, `name` for form submission, `block`, `showCheck` and an opt-in `tooltip` for icon-only items.
- e930050: Add `Toolbar`, `ToolbarButton`, `ToolbarLink`, `ToolbarToggleGroup`, `ToolbarSeparator` and `ButtonGroup` (ui family).

  - `Toolbar` is a named `role="toolbar"` on bits-ui: one Tab stop, with arrow keys across all its controls.
  - `ToolbarToggleGroup` puts a toggle set inside the toolbar's single Tab stop.
  - `ButtonGroup` is a named daisyUI `join` whose buttons, each with `class="join-item"`, stay independent Tab stops.

### Patch Changes

- bbabaef: Doc comments: the exported types that lacked one (`BarSegment`, `StatDelta`, `TimelineDate`, `TimelineEntry`, `tokenise`) gain one, `CommandItem` and `TipStack` hover their own comment rather than their module's, and the first sentences of the infobox row, hotkey, SEO, canvas, chart and tip types stand alone. The README now documents every export, with corrected defaults and examples that compile.
- 6f21c90: Dependency updates: `@thomasfosterau/charts` now depends on `effect` 4.1.2 (was 4.1.0), and `@thomasfosterau/components` on `@lucide/svelte` ^1.69.0 (was ^1.65.0).
- bbabaef: `EntityForm`'s emitted types name their owners: `fieldProps` values are the form library's widget `props()` shape and `enhance` returns the store's own `props` type (both structurally unchanged). The root errors now come from the store's `errorsAt([])` instead of a cast into its error tree; behaviour is unchanged.
- d729e10: Drop the redundant `| undefined` the type-aware lint flagged on optional parameters and on `StaticMapRequest.overlay` (`unknown` already includes it), and quote the package names that opened the `@thomasfosterau/charts` entry modules' doc comments, which a JSDoc reader took for tags. The declared types are unchanged.

## 0.1.0

### Minor Changes

- 8129ae0: The generic components that still lived in the apps. Each ships with a story and a browser test.

  - **Added `@thomasfosterau/components/seo`**, a new entry point with:
    - `Head`: title with site-name suffix, canonical on the production origin through `canonicalHref` (defaults to the context `href`), `hreflang` alternates, feed link, Open Graph and Twitter / X tags, share image, `article:*` and `prev` / `next`.
    - `JsonLd`: one XSS-safe JSON-LD block.
    - `serializeJsonLd`
    - `ogImageUrl` and its param-name / length-cap / size constants: the content-addressed share-card URL builder.
  - **Added `@thomasfosterau/components/entity-form`**, a new entry point: `EntityForm` renders `@thomasfosterau/effect-forms-svelte` `defineEntityForm` definitions through this library's field primitives. `@thomasfosterau/effect-forms-svelte` is a new **optional** peer, needed only by this entry. The entry is built and tested against `effect@4.0.0-rc.118`, so install `effect >=4.0.0-rc.118` alongside it; nothing else in this package imports Effect.
  - **Added to `/citations`:** `BookCitation`, `ChapterCitation`, `ScholarlyArticleCitation`, `ThesisCitation`, `ReportCitation` and `Publisher`, the CSL-type renderers. They take local record types (`BookRecord`, `ChapterRecord`, `ScholarlyArticleRecord`, `ThesisRecord`, `ReportRecord`, `PublisherRecord`, `CitationDate`) that will align with `@thomasfosterau/biblio` once it is published.
  - **Added** `Year` (formatting), `ContextLinks` (links), `PushToggle` (fields) and `imageDimensions` / `ImageDimensionsUnavailable` (media).
  - **Changed:** `CreditList`'s optional props and `Credit` members now accept an explicit `undefined`, and a trailing role label no longer leaves a space before the caller's punctuation. `ImageInput` now measures through `imageDimensions`; its behaviour is unchanged.

- bd7ecbd: Releases are published through npm Trusted Publishing (OIDC), from a protected `release` environment, instead of a long-lived `NPM_TOKEN`. The published tarballs are packed by pnpm, so `catalog:` and `workspace:*` specifiers resolve to real version ranges exactly as before; no change to either package's API.
- 5fbc916: First full release of the shared component library (the maps components ship as `@thomasfosterau/components-mapbox`), rebuilt on Tailwind CSS 4 + daisyUI 5 + bits-ui 2.

  The package has never been published, so this is the shape the first real release takes rather than a migration. A minor bump because the package is pre-1.0 (`0.1.0` → `0.2.0`).

  - **Removed** the Melt UI seed components (`Button`, `Card*`, `Dialog`, `Select`, `Tooltip`), the `SelectItem` type and the `./styles.css` export from the earlier scaffold. `melt` is no longer a dependency; interaction is bits-ui 2 throughout.
  - **Added** twelve core families, re-exported from the root barrel — `ui`, `layout`, `feedback`, `fields`, `forms`, `data`, `infobox`, `formatting`, `links`, `media`, `hotkeys`, `search` — plus four separate entry points so a consumer that never uses them never loads them: `@thomasfosterau/components/citations`, `/canvas`, `/charts` and `/tips`. The maps family is **not** an entry point of this package: it needs a specific third-party engine (`mapbox-gl`), and a component that needs one lives in its own package adjacent to this one, so this one stays free of it — it ships as `@thomasfosterau/components-mapbox`, where `mapbox-gl` is a required peer.
  - **Added** the `./theme.css` export: two daisyUI themes (`light`/`dark`) on neutral defaults, including four validated `--color-chart-*` categorical slots, that a consumer is expected to redeclare.
  - **Added** the app-integration seam, `setComponentsContext`/`getComponentsContext` (`locale`, `href`, `navigate`, `isCurrent`) — the one injected dependency every component that resolves a link, navigates, or formats a locale-aware value reads from, so the package stays usable outside SvelteKit.
  - **Convention throughout:** every user-facing string is a prop with an English default (no message catalogue — an i18n app passes its own messages at the call site); every component spreads the native attributes of the element it renders and merges the caller's `class` last; no Effect outside the optional `/entity-form` entry.
  - Reviewed in Storybook 10 with the a11y addon, tested in headless Chromium under Vitest browser mode — one story and one browser test per component, asserting accessible name, role and (for interactive components) keyboard path.

  See [`packages/components/README.md`](../packages/components/README.md) for the full component reference and app-integration guide.

- 08e02ed: Both packages declare the `svelte` peer as `^5.40.0` (raised from the unreleased `^5.30.1`). `@thomasfosterau/effect-forms-svelte@0.2.0`, the optional peer behind the `@thomasfosterau/components/entity-form` entry, declares `svelte` `^5.40.0`, so 5.40.0 was already the real floor for any consumer of that entry; both packages now declare it, so they stay on one floor. A consumer on svelte older than 5.40 gets a peer warning (or an install error under `strict-peer-dependencies`) and should upgrade svelte. No API change.

### Patch Changes

- adc2b53: Every component now carries a `<!-- @component -->` summary, so editors show it on hover, and its props carry doc comments, including `@defaultValue` wherever a default is set. Exported helpers and class tables that had no doc comment now have one. No API change.
- 5bdb819: Tested against effect 4.0.0 (the `entity-form` entry's browser suite and story now run on it); peer floor unchanged.
- 4443925: Every optional property of the exported record and option types now accepts an explicit `undefined`, so a caller compiled with `exactOptionalPropertyTypes` can forward its own optional fields (`{ year: reference.year }`) instead of spreading them conditionally: `Citation`, `Footnote`, `TipConfig`, `TipState`, `TipStoreOptions`, `CanvasElement`, `Transform` and `HistoryEntry` in `@thomasfosterau/components`, the members of `setComponentsContext`'s argument, and `MapCamera`, `MapShape` and `StaticMapRequest` in `@thomasfosterau/components-mapbox`. An explicit `undefined` reads as absent, as omitting the field does. No runtime change.
- 2493b82: Every optional prop these packages declare now accepts an explicit `undefined`, so a wrapper compiled with `exactOptionalPropertyTypes` can forward its own optional prop (`<NumberFormat {maximumFractionDigits}>`, `<DynamicMap {label}>`) instead of spreading it conditionally. An explicit `undefined` falls back to the prop's default, as omitting it does. No runtime change.
