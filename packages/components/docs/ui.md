# UI: buttons, badges and surfaces

Each component's props, defaults, snippets and ARIA contract are in its doc comments, so they show on hover in your editor and in the generated `.d.ts`; this guide covers what a doc comment cannot: how the family fits together, which component to choose, and worked examples.

Buttons, badges and surfaces — the family every other family builds on: `Alert` is what a form's errors surface in, `Card` is the surface a section is drawn on, `Button` is what a dialog's actions are. An icon-only control is an `IconButton`, never a `Button` with an `aria-label` and empty text: `Button`'s `children` is its name, and `IconButton` adds the required `label`, the tooltip and the 24×24 target.

`Tooltip` is for a few words of supplementary text on hover and focus, and must hold nothing interactive. For a paragraph, or anything with a link, use `ContextualHelp`, which opens a popover on click (see [fields](fields.md#contextual-help)). A lone `Tooltip` works with no setup. Wrap a row of them in `TooltipProvider` (every `Toolbar` already is one) and, once one has shown, the next opens at once and only one shows at a time.

`ui` also exports:

- **`tones.ts`** — the daisyUI vocabulary as types: `Tone` (the semantic colours), `StatusTone` (`'info' | 'success' | 'warning' | 'error'`, what `Alert` takes), `Size` (`'xs'`…`'xl'`), `HeadingLevel` (`1`…`6`), `ButtonVariant`, `ButtonShape` (`'default' | 'pill'`), `BadgeVariant`, `AlertVariant`, `LinkVariant` (`'primary' | 'muted' | 'plain'`), `CardVariant` (`'border' | 'dash' | 'plain'`), `DividerAlign`, `SpinnerVariant`, `DisclosureVariant` (`'arrow' | 'plus' | 'plain'`) and `ChipSize` (`'sm' | 'md'`), `AvatarShape` (`'circle' | 'rounded' | 'square'`). Each has a literal `Record<K, string>` class table, so Tailwind's scanner sees every class: `buttonTone`, `buttonVariant`, `buttonShape`, `buttonSize`, `badgeTone`, `badgeVariant`, `badgeSize`, `alertTone`, `alertVariant`, `progressTone`, `dividerTone`, `dividerAlign`, `dividerOrientation`, `loadingVariant`, `loadingSize`, `rangeTone`, `linkVariant`, `cardVariant`, `cardSize`, `collapseVariant` (the `Disclosure` marker), `chipSize`, `chipSwatchSize`, `avatarSize`, `avatarShape`, plus the prefix-free `backgroundTone` and `textTone` for a swatch or segment of your own.
- **`colour-token.ts`** — `colourTokenStyle`, for binding a component's colour custom property to a theme token, and the two properties it binds: `BADGE_COLOUR_PROPERTY` (`'--badge-colour'`, `Badge`'s) and `CHIP_COLOUR_PROPERTY` (`'--chip-colour'`, `Chip`'s).
- **`menu-context.ts`** — `MenuMode` (`'dropdown' | 'context' | 'nav'`) and `getMenuMode()`, which tells a menu item of your own which kind of menu it is in: `'dropdown'` inside a `DropdownMenu`, `'context'` inside a `ContextMenu`, otherwise `'nav'`.

**A row that might not fit: `Overflow`.** It shows as many of its `items` as fit and moves the rest, lowest `priority` first, into a trailing "More" `DropdownMenu`, loaded with a dynamic `import()` the first time anything overflows. A `pinned` or `current` item never moves. `collapseFrom` picks the end that goes first (`'middle'` keeps the first and last, as `Breadcrumbs overflow` does), and each hidden item appears exactly once, in the menu, as a `MenuItem` that keeps its `href` and `aria-current`. In a `div` row, the `item` snippet spreads its third argument onto its root element; in a `ul` or `ol` the component wraps each item in an `<li>`. Until the first measure the row wraps, so a reader without script sees every item; `data-overflow-ready` marks the measured row. `Tabs mode="links"`, `Breadcrumbs`, `Toolbar` and `ButtonGroup` take an `overflow` prop built on it. Panel tabs don't: a menu item cannot be a `tab`. A `trigger` snippet renders the "More" button yourself, spreading the `props` it is given, and `onHiddenChange` reports the hidden items.

```svelte
<Overflow items={actions} aria-label="Bed actions" class="gap-1">
  {#snippet item(action, _index, attributes)}
    <button {...attributes} class="btn btn-sm" onclick={action.onSelect}>{action.label}</button>
  {/snippet}
</Overflow>
```

**A toolbar that might not fit.** `Toolbar` and `ButtonGroup` take their controls as `items` (`Overflow` entries) and an `item` snippet instead of `children`, and with `overflow` move what doesn't fit into a trailing "More" menu. In a `Toolbar` each item is a `ToolbarButton` or `ToolbarLink` spreading the snippet's third argument; "More" is the last arrow-key stop, a hidden control leaves the arrow-key order, and the toolbar stays one Tab stop, which passes to a visible control when its holder moves into the menu. An overflowing toolbar or group is horizontal.

**A field in a toolbar is a `ToolbarInput`.** "Find", a page number, a zoom level: it joins the toolbar's arrow-key order, keeps ← / → for its caret until the caret reaches the end they point to, keeps Home and End, and selects its text when an arrow key lands on it. Disabled controls, a disabled `ToolbarToggleGroup` and a `Toolbar` with `disabled` stay in the arrow-key order as `aria-disabled`, so a reader moving along the toolbar still finds them. The toolbar takes its arrow keys before its controls do, so a `DropdownMenu` whose trigger is a `ToolbarButton` leaves ↑ / ↓ to a vertical toolbar and opens with Enter or Space.

```svelte
<Toolbar label="Bed actions" items={actions} overflow>
  {#snippet item(action, _index, attributes)}
    <ToolbarButton {...attributes} onclick={action.onSelect}>{action.label}</ToolbarButton>
  {/snippet}
</Toolbar>
```

**A long menu can filter.** `DropdownMenu filterable` puts a search box above the items: typing hides the items whose text doesn't contain the query, and their empty groups and separators with them, and hidden items leave the arrow-key order. Focus starts in the box, typeahead stays off while typing, ↓ moves into the matches, and a `role="status"` line says `emptyLabel` when none match. The query clears when the menu closes. Items inside a `MenuSub` aren't filtered, only its own label. For picking a value rather than running a command, use a `Combobox`.

**Menus that open on hover.** `openOnHover` opens a `DropdownMenu` when a mouse rests on its trigger for `openDelay` (100 ms) and closes it `closeDelay` (300 ms) after the pointer leaves both. A hover-opened menu leaves focus and scrolling alone; a click on the trigger pins it open. Keyboard and touch work as before, so keep it for menu bars and toolbars where hovering across neighbours is expected.

**A default action with alternatives is a `SplitButton`.** "Save ▾" runs Save on the main part and offers "Save as draft" behind the chevron: two Tab stops in a `join`, with the alternatives as the same `MenuItem`s a `DropdownMenu` takes. Name the chevron for what it holds (`menuLabel="More save options"`), not "More". Like `DropdownMenu`, it loads bits-ui's menu runtime, so keep it off components every page renders.

**A link's preview is supplementary.** `LinkPreview` shows a card while a link is hovered or keyboard-focused: a taxon's photo, an author's bio. The card takes no focus and never shows on touch, so the link's name and its destination must carry the meaning, and nothing interactive goes in the card; a "Follow" button there is unreachable by keyboard and belongs in a `Popover`. `Tooltip` is for a few words, `LinkPreview` for a card, `Popover` for anything you act on. `load` fetches the card's data the first time it opens.

**A link on its own line is a `LinkCard`.** Where `LinkPreview` adds a hover card to a link in running text, `LinkCard` is the link, drawn as a preview card: site name, title, description, image and favicon, from metadata the app has already fetched (it fetches nothing). The whole card is one link named by its title, so put nothing interactive in it or beside it in the same box. `variant="compact"` puts a thumbnail beside the text, for a list of links. Without a title the card names itself by the URL's host and path.

**How much a `Popover` holds.** `modal` is `'trap-focus'` by default: Tab stays in the panel until it closes. `false` lets Tab and focus leave, for a panel beside the work, and `true` also stops the page scrolling. `openOnHover` opens it after `openDelay` when a pointer rests on the trigger. A panel opened that way takes no focus and traps none until it is pressed, so it never steals the reader's place; keyboard and touch users open it by pressing, as before. It is a native `popover="auto"`: opening another one closes it, unless the other was opened from inside it. Popups opened inside the panel (a `MultiSelect`, a `DatePicker`, a `Dialog`, or a bits-ui one of your own) render in it, so they open over it.

**Placing a popup of your own.** `Popover`, `Tooltip` and `LinkPreview` are placed by the `positioned({ anchor, side, align, offset })` attachment, and so can yours be (a list at the caret, a callout on a canvas). It uses CSS anchor positioning, and measures the same place in script in a browser without it. The menus are in the top layer too, but bits-ui's Floating UI places them, as it does its listboxes. The popup goes `position: fixed` against the anchor, flips to the opposite side when it doesn't fit, then shifts along it, and is hidden while the anchor is scrolled out of view (`hideWhenDetached: false` keeps it). `alignOffset` moves it along the side, `collisionPadding` keeps it off the viewport's edges and `avoidCollisions: false` stops it moving at all. It gets `--anchor-width` and `--anchor-height` to size from (`min-width: var(--anchor-width)`), `data-side` with the side it settled on (style an arrow from that, not from `@container anchored()`, which is Chrome only), and `data-anchor-hidden`. A `transform` on an ancestor makes `position: fixed` relative to it, so render the popup outside one, in a portal or the top layer.

**A menu bar for a desktop-class app.** `Menubar` (from `@thomasfosterau/components/menubar`) is the File · Edit · View row an editor puts above its canvas: one Tab stop, ← / → between menus, and once one menu is open ← / → move straight to the neighbour's. Each `MenubarMenu` takes the same `MenuItem`, `MenuSeparator`, `MenuCheckboxItem`, `MenuRadioGroup` and `MenuSub` children a `DropdownMenu` does, and `MenuItem`'s `hotkey` shows the shortcut. Bind `value` to open a menu from code (a hotkey for "View"); it is `''` when none is open.

**A context menu is never the only route to an action.** It is invisible until summoned: keyboard users can open it with Shift+F10 or the Menu key on the focused region (touch users with a 500 ms long press), but touch screen-reader users and many keyboard users never discover it. Put every action in a `ContextMenu` somewhere visible as well — a row's "More" `DropdownMenu`, a toolbar. The menu children (`MenuItem`, `MenuSeparator`, `MenuCheckboxItem`, `MenuRadioGroup` / `MenuRadioItem`, `MenuSub`) import nothing from bits-ui: `DropdownMenu`, `ContextMenu` and `Menubar` lend them their bits-ui parts through context, so a page that only renders a navigation `Menu` never loads the menu runtime.

- **`slug.ts`** — `slugify`, used by `Heading`.
- **`truncate.ts`** — `truncateText(text, width, measure, position, keepEnd?)`, the measured start and middle cuts `Truncate` makes, with `defaultKeepEnd` (the last path segment or a short extension) and `canvasMeasure(element)`.

**`Truncate` or `ExpandableText`.** `Truncate` is one line that may not fit: a file name, a path, a branch, a table cell. It cuts at the `end` (CSS), the `start` or the `middle` (measured, keeping the extension or last path segment: "IMG_2024…_0412.jpg"), and keeps the full text as the content screen readers read and what a copy puts on the clipboard, with a tooltip on hover (or on focus of an enclosing link) only while it is cut. `ExpandableText` is prose that runs to several lines, behind a "Show more" toggle.

```svelte
<Truncate text={file.name} position="middle" mono />
```

**`Watermark`** tiles a faint mark ("DRAFT", "Sample", "Confidential, ada@example.org") behind its content, or over it with `layer="over"`, and keeps it in print unless `print={false}`. The mark is `aria-hidden` and takes no pointer events. The status it shows is also visually hidden text at the start (`statusLabel`, which defaults to the content), so a screen reader hears the same status. When the status matters, also put it where everyone reads it, such as the heading ("Plan (draft)") or a `Badge`. A watermark is a status indicator, not access control: anyone can remove it in their browser, so it doesn't try to stop them.

```svelte
<Watermark content="DRAFT"><PlanView {plan} /></Watermark>
<Watermark content={['Confidential', user.email]} layer="over"><Report {report} /></Watermark>
```

**Chips: which one.** `ActionChip` is the pill-shaped control: an assist chip (`kind="assist"`, the default) is a contextual action, a button or, with `href`, a link ("Directions"); a filter chip (`kind="filter"`) is an `aria-pressed` toggle with a check while on ("Annuals"), bound through `selected`; a suggestion chip (`kind="suggestion"`) is a quick reply or suggested search. Group them in a `ChipGroup`, a named `role="group"` that wraps; each chip stays its own Tab stop, because filter chips are independent toggles rather than a toolbar. Suggestions that appear as the reader works belong in a polite live region of your own. They are presets over `Button`, `LinkButton` and `ToggleButton` with `shape="pill"`. `Chip` is something else: a colour swatch beside a short code, for legends. `Badge` is a label that does nothing, and a removable token is a `TagsInput` entry.

```svelte
<script lang="ts">
  import {
    Button,
    LinkButton,
    Link,
    Card,
    EmptyState,
    Alert,
    Heading,
    Disclosure,
  } from '@thomasfosterau/components';
  import { Plus } from '@lucide/svelte';
</script>

<Button tone="primary" loading={saving} onclick={save}>
  {#snippet icon()}<Plus class="size-4" aria-hidden="true" />{/snippet}
  Add a plant
</Button>
<LinkButton href="/gardens/new" tone="primary">Start a garden</LinkButton>

<!-- A bare Card is exactly `card card-border bg-base-100 shadow-sm` plus a padded body. -->
<Card title="Tomato 'Black Krim'">
  <p>Sown 14 September; two of six seedlings survived the frost.</p>
  {#snippet actions()}<Button tone="primary" size="sm">Open</Button>{/snippet}
</Card>

{#if gardens.length === 0}
  <EmptyState title="No gardens yet" description="Start with one and add the plants later." />
{/if}

{#if error}<Alert tone="error" title="Could not save">{error}</Alert>{/if}

<Heading level={2} anchor>Growing conditions</Heading>
<Disclosure title="Add an anatomy record" bind:open={sectionOpen}>
  <AnatomyForm />
</Disclosure>
```

```svelte
<script lang="ts">
  import {
    Menu,
    DropdownMenu,
    MenuItem,
    MenuSeparator,
    Button,
    ThemeToggle,
  } from '@thomasfosterau/components';
  import { ChevronDown } from '@lucide/svelte';
</script>

<!-- Sidebar: a landmark, a list, links, aria-current from the context. -->
<Menu label="Primary">
  <MenuItem href="/gardens">Gardens</MenuItem>
  <MenuItem href="/taxa">Taxa</MenuItem>
</Menu>

<!-- Account menu: bits-ui roving focus, typeahead, Escape, focus return. -->
<DropdownMenu label="Account">
  {#snippet trigger({ props })}
    <Button {...props} variant="ghost">
      Ada Lovelace<ChevronDown class="size-4" aria-hidden="true" />
    </Button>
  {/snippet}
  <MenuItem href="/account">Your profile</MenuItem>
  <MenuSeparator />
  <MenuItem onSelect={signOut}>Sign out</MenuItem>
</DropdownMenu>

<ThemeToggle lightTheme="garden-light" darkTheme="garden-dark" storageKey="garden:theme" />
```

**A floating panel is a tool window, not a dialog box.** `FloatingPanel` is non-modal: a `role="dialog"` without `aria-modal` or a focus trap, so the canvas or map behind it stays usable. Choose it for a layers list, an inspector or a legend the reader moves out of the way; choose `Popover` for something anchored and transient, `Dialog` or `Drawer` for something that demands an answer. Render it inside its `boundary` (a positioned element) to keep it there; `rect` is in pixels from the boundary's corner and keeps its proportion when the boundary resizes, so bind and persist it if you like. The title bar is the keyboard route to every gesture: arrows move it, Shift+arrows resize it, Home and End send it to an edge, Enter maximises, and each change is announced. F6 cycles focus between open panels and the page, and Escape returns to the page without closing the panel.

**A popout is the same content in another window.** `PopoutWindow` moves its children into an always-on-top Document Picture-in-Picture window (Chromium), or a popup elsewhere (`mode="popup"` always uses one), and back. It stays one Svelte tree, so state, contexts, links and locale carry over; the page's stylesheets and its `<html>` `lang`, `dir`, `class` and `data-theme` are copied and kept in step. Menus, popovers and tooltips inside it open in that window. Opening needs a click; a refused window is announced, and while the content is out a status line says where it went with a "Bring back" button (or the `placeholder` snippet). Focus goes into the window and comes back to the pop-out button when it closes, by that button or by the window's own close button.

**A workspace manages several panels.** Put `FloatingPanel`s inside a `PanelWorkspace` and they stay inside its area without a `boundary`. Its Window menu lists the open panels (choosing one brings it to the front and focuses it) and minimises, tiles, cascades or closes them; it is the keyboard path to every panel, and F6 still cycles them. A minimised panel leaves the area for the tray, a toolbar of restore buttons, and focus goes with it.

`LanguageSwitcher` names each locale in its own language (`Intl.DisplayNames`, so no hand-written map) and picks its shape by count: with two locales, one control naming the other language ("Español", announced as "Switch to Español"); with more, a `DropdownMenu`. Pass `href` and the items are links that work without JavaScript, or `onSelect` to switch in place:

```svelte
<script lang="ts">
  import { LanguageSwitcher } from '@thomasfosterau/components';
  import { getLocale, locales, setLocale } from '$lib/paraglide/runtime';
  import * as m from '$lib/paraglide/messages';
</script>

<LanguageSwitcher
  {locales}
  current={getLocale()}
  onSelect={setLocale}
  label={m.language()}
  switchLabel={(language) => m.switch_language({ language })}
/>
```

**A floating action button is the screen's one primary action.** `FloatingActionButton` is fixed bottom-end above the safe area (`position` moves it to `start` or `center`, or `inline` leaves placement to you); it renders a link when given `href`, and its name is always `label`, visible when `extended`. `collapseOnScroll` folds an extended label away while the page scrolls down and brings it back on the way up. `FabMenu` is a speed dial for two or three related actions: a disclosure button (`aria-expanded`) revealing a labelled group of buttons and links, closed by Escape, by choosing an item or by focus leaving. Neither imports bits-ui. Give the page's last row room (`pb-24`) so the button never covers it.
