# Layout: landmarks, navigation and spacing

The landmarks a page is assembled from, and the blocks inside them. Each component's props, defaults, snippets and ARIA contract are in its doc comments, so they show on hover in your editor and in the generated `.d.ts`; this guide covers what a doc comment cannot: how the family fits together, which component to choose, and worked examples.

Structure only, never copy: every component takes the app's content as snippets and owns just the element that carries the semantics.

**`Sidebar` or `BottomNav`?** The same destinations, by width: a standing `Sidebar` from `sm` up, a `BottomNav` below it. Hide the inactive one with `hidden` / `sm:hidden` (never `invisible` or opacity), so exactly one "Primary" navigation landmark is in the tree, and pad the page for the fixed bar:

```svelte
<Sidebar class="hidden sm:block" label="Primary">…</Sidebar>
<Main class="pb-(--bottom-nav-height) sm:pb-0">…</Main>
<BottomNav class="sm:hidden">
  <BottomNavItem href="/gardens" label="Gardens" icon={gardensIcon} />
  <BottomNavItem href="/taxa" label="Taxa" icon={taxaIcon} />
</BottomNav>
```

**Arrow keys in navigation lists.** `Menu` and `NavigationRail` add arrow keys to their links: Down / Up in a column, and Right / Left in a row (a `menu-horizontal` `Menu`), swapped in RTL. Focus stops at either end and skips `aria-disabled` and hidden links, and Tab still visits every link, so this is a shortcut rather than roving focus. An arrow with a modifier, or one the app already handled, is left alone. At an end the arrow keeps its default, so it still scrolls the page. Use the `navigationArrows(orientation?)` attachment on any other list of links. Without an `orientation`, it reads the list's layout.

**One set of destinations, three widths.** Declare the app's top-level destinations once, as `NavDestination`s (`href`, `label`, `icon`, `currentIcon?`, `badge?`, `compact?`), and give them to `AppShell`: a bottom bar on a phone, a `NavigationRail` on a tablet or a narrow window, a `Sidebar` on a desktop. `compact: false` keeps a destination out of the bar, which holds five at most. The tiers are switched by CSS, so server-rendered markup is right at every width, with one "Primary" landmark:

```svelte
<script lang="ts">
  import { AppShell, type NavDestination } from '@thomasfosterau/components';
  const destinations: readonly NavDestination[] = [
    { href: '/gardens', label: 'Gardens', icon: gardensIcon },
    {
      href: '/inbox',
      label: 'Inbox',
      icon: inboxIcon,
      currentIcon: inboxFilledIcon,
      badge: unread,
    },
    { href: '/settings', label: 'Settings', icon: settingsIcon, compact: false },
  ];
</script>

<AppShell {destinations} {brand} {account}>{@render children()}</AppShell>
```

Without `AppShell`, `Sidebar` and `BottomNav` take the same list as `destinations`, so an app that lays out its own frame still declares them once. Both resolve hrefs and mark the current one through the components context; `BottomNav` leaves out `compact: false`, and either renders `children` after the destinations, so hand-written items still work. `AppShell` builds its sidebar and bottom bar this way.

```svelte
<Sidebar class="hidden sm:block" {destinations} /> <BottomNav class="sm:hidden" {destinations} />
```

**Drill-down screens.** For list → item → sub-item flows on a phone, render each screen as a `StackPage` (`title`, `backHref`) inside a `NavigationStack`, and report navigations to the stack from the router. A push slides the new screen in and focuses its `h1`; a pop slides back and returns focus to the row the reader opened, the step most web apps miss. The Back link is a real link named for where it goes ("Back to Beds"), and on touch a swipe from the leading edge follows it. Routing stays the app's; in SvelteKit the root layout wires it in three lines:

```svelte
<script lang="ts">
  import { onNavigate } from '$app/navigation';
  import { createNavigationStack, NavigationStack } from '@thomasfosterau/components';

  const stack = createNavigationStack();
  onNavigate((navigation) => stack.onNavigate(navigation));
</script>

<NavigationStack>{@render children()}</NavigationStack>
```

`onNavigate` infers the direction (browser Back, or a link to the current screen's `backHref`, is a pop; anything else a push); pass a second argument (`'push' | 'pop' | 'replace'`) to override it. The slides are in `theme.css` and stand down under `prefers-reduced-motion`; without the View Transitions API navigation is instant and focus behaves the same.

**A box that scrolls.** Most scroll containers need only `overflow-auto` and the browser's own scrollbars. Use `ScrollRegion` (with a `label`) when the box may hold no focusable content, such as release notes or a long description. While it overflows, it is a named `region` and a Tab stop, so a keyboard user can reach it and scroll it. When everything fits, it's a plain `<div>`. It marks the edges it hides content past (`data-overflow-y-start`, `data-overflow-y-end` and the `x` pair, which follow `dir`). It also writes how many pixels each edge hides to `--scroll-area-overflow-y-start` and the matching properties, so a `mask-image` can fade only the edges that have more to show. It keeps native scrollbars: thin, with a stable gutter.

**Tabs over panels.** By default a tab is selected as the arrow keys reach it. Set `activateOnFocus={false}` when a panel is slow to render: the arrows then only move focus, and Enter or Space selects. `orientation="vertical"` puts the tabs in a column beside the panel, moved with ↑ / ↓. Hidden panels stay mounted, so a half-filled form in one survives a switch; `keepMounted={false}` renders only the selected panel. `indicator` slides one underline (`border`) or pill (`box`) to the selected tab, placed by the `--active-tab-left`, `-top`, `-width` and `-height` properties the strip measures onto itself. Every part carries `data-activation-direction` (`left`, `right`, `up` or `down`), so a panel transition can follow the selection. A disabled tab stays reachable with the arrow keys, so a screen reader finds it, but never becomes selected.

**App tabs.** `TabOverview` is a Safari-style overview of an app's own tabs, for an app that keeps a history per tab (effect-platform-browser's `AppTabs` does). It renders the current page as `children`; `show()` (through `bind:this`) zooms the page out into its card in a grid of `TabCard`s, and picking a card zooms back into that tab once the `onpick` promise has put its page in place. The zoom is a view transition between two elements named `TAB_ZOOM_NAME`; without view transitions, or under reduced motion, the grid fades. In the grid the arrows move in two dimensions, Enter opens, Delete closes and Escape goes back; a card swiped sideways closes. `withTabZoom(update)` runs any change inside the same zoom, for an app that opens the overview from elsewhere.

`TabSwitcherBar` is the bottom toolbar that goes with it, as mobile Safari's address bar: the current tab's title in a scroll-snapping strip that a sideways swipe moves to the neighbouring tab, previous and next buttons, and a count button that opens the overview on a tap and a menu (New tab, Close tab) on a long press, a right click or ↓. Each switch slides the page the same way inside a view transition (`withTabSlide`), or fades it under reduced motion. Under a `HotkeyProvider` it registers `g t` and `g T` for the next and previous tab, `t o` for the overview, `t n` for a new tab and `t x` to close the current one; `shortcuts` rebinds or turns them off.

`layout` also exports `types.ts` (`Crumb`, `TabItem`, `FilterOption`, `TabsMode`, `TabsVariant`, `tabsVariant`, `tabsSize`) and `nav-destination.ts` (`NavDestination`, `NavBreakpoints`, `MediumAt`, `ExpandedAt`).

```svelte
<script lang="ts">
  import {
    Main,
    PageHeader,
    Breadcrumbs,
    Section,
    DetailLayout,
    Infobox,
    Tabs,
    Sidebar,
    MenuItem,
  } from '@thomasfosterau/components';
</script>

<Main class="mx-auto max-w-5xl space-y-8 p-6">
  <PageHeader
    title="Tomato 'Black Krim'"
    subtitle="Solanum lycopersicum"
    actionsLabel="Plant actions"
  >
    {#snippet eyebrow()}
      <Breadcrumbs items={[{ label: 'Gardens', href: '/gardens' }, { label: 'Tomato' }]} />
    {/snippet}
  </PageHeader>

  <!-- `count` is the unpaged total; the rows are a preview, so the two differ. -->
  <Section title="Observations" count={1284} description="The most recent three.">
    <ul>
      {#each recent as row (row.id)}<li>{row.label}</li>{/each}
    </ul>
  </Section>
</Main>

<!-- DetailLayout opens NO landmark of its own: it goes inside `Main`, so the page keeps one `<main>`. -->
<Main>
  <DetailLayout asideLabel="Key facts">
    {#snippet header()}<PageHeader title="Rosa canina" subtitle="Dog rose" />{/snippet}
    {#snippet aside()}<Infobox title="Rosa canina" rows={facts} />{/snippet}
    {#snippet body()}<p>{article}</p>{/snippet}
  </DetailLayout>
</Main>

<!-- A widget: one document, panels swapped in place. -->
<Tabs items={views} bind:value={tab}>
  {#snippet panel(item)}<ResultsTable view={item.value} />{/snippet}
</Tabs>
<!-- Navigation: separate routes — anchors and `aria-current`, never `role="tab"`. -->
<Tabs items={views} mode="links" label="Results views" />
<!-- Too many to fit: the rest go into a "More" menu; the current tab always stays. -->
<Tabs items={sections} mode="links" label="Sections" overflow />
<Breadcrumbs items={trail} overflow />

<Sidebar title="Browse">
  {#snippet brand()}<a href="/" rel="home">Home</a>{/snippet}
  <MenuItem href="/posts">Posts</MenuItem>
  <MenuItem href="/tags">Tags</MenuItem>
</Sidebar>
```

### Layout primitives and spacing scale

`VStack`, `HStack`, `Cluster`, `Grid`, `Spacer` and `Fits` are thin, typed wrappers over Tailwind utilities with a constrained vocabulary. Use them where the spacing should follow the library's rhythm (a stack of fields, a row of buttons, a grid of cards). Write raw Tailwind for one-off layout the scale has no step for. The tokens are literal tables in `layout/space.ts`, exported from the barrel:

| Token | Steps |
| --- | --- |
| `Gap` → `gapClass` | `none` 0, `xs` 0.25rem, `sm` 0.5rem, `md` 1rem (default), `lg` 2rem, `xl` 3rem |
| `MinItem` → `minItemClass` | `xs` 10rem, `sm` 12rem, `md` 16rem, `lg` 20rem: the narrowest a `Grid` item gets |
| `FitsBreakpoint` | `20rem`, `28rem`, `36rem`, `48rem`, `64rem` |

`ui/Stack` is a different thing: daisyUI's overlapping pile of cards.

### Scroll behaviours

`Navbar` and `PageHeader` take the top-bar behaviours the platforms ship (iOS large titles, Compose's `TopAppBar` scroll behaviours), so an app doesn't write its own scroll listeners. Each reads the scroll position at most once per frame, from the window or from `scrollContainer`.

```svelte
<Navbar scrollBehavior="pinned" {start} />
<Main>
  <PageHeader title="Tomato ‘Black Krim’" collapsedTitle="Black Krim" scrollBehavior="collapse" />
  …
</Main>
```

- **`Navbar` `scrollBehavior`.** `'static'` (the default) is in the flow. `'pinned'` sticks to the top. `'hide-on-scroll'` sticks, slides away while scrolling down, and comes back scrolling up or as soon as anything in it takes focus, so a keyboard user never tabs into a hidden bar. Under `prefers-reduced-motion` a hide-on-scroll bar stays pinned.
- **`elevateOnScroll`.** The bar's border and shadow appear only once content is under it (`data-scrolled` is set then). It is on by default for a stuck bar.
- **Anchors land below a stuck bar.** A pinned or hide-on-scroll `Navbar` sets `--navbar-offset` (its height, or `0px` while hidden) and `scroll-padding-top: var(--navbar-offset)` on the scroller, and removes both when it unmounts.
- **`PageHeader` `scrollBehavior="collapse"`.** When the large title scrolls up under the top (below a stuck `Navbar`), a compact bar with `collapsedTitle` fades in. It falls back to `title` when that is a string. The bar is `position: fixed`, so nothing below it moves. It is `aria-hidden`, so the heading stays the page's one `h1` at every scroll position. Under reduced motion it switches at halfway instead of fading.

### DashboardGrid

`DashboardGrid` lays out tiles (stat tiles, charts, lists, maps) on a column grid and lets the reader arrange them. Each tile is an `id`, a `title` and a `content` snippet; where it sits is a `TileLayout` (`x`, `y`, `w`, `h` in cells, and `hidden`) in the bindable `layout`, which the app persists per reader.

```svelte
<script lang="ts">
  import { DashboardGrid, StatTile, type TileLayout } from '@thomasfosterau/components';

  let layout = $state<TileLayout[]>(saved ?? defaults);
</script>

{#snippet rainfall()}<StatTile label="Rainfall" value="12 mm" />{/snippet}
{#snippet tasks()}<TaskList … />{/snippet}

<DashboardGrid
  tiles={[
    { id: 'rainfall', title: 'Rainfall', content: rainfall, sizes: ['sm', 'md'] },
    { id: 'tasks', title: 'This week', content: tasks, sizes: ['md', 'lg', 'tall'] },
  ]}
  bind:layout
  defaultLayout={defaults}
  onLayoutChange={(next) => save(next)}
/>
```

- **Edit mode.** "Edit dashboard" (a toggle button) shows each tile's Move handle and options menu, plus Add widget (removed tiles) and Reset layout (with `defaultLayout`, after a confirmation). Outside edit mode a tile has no controls.
- **Moving.** The handle drags with a pointer, or picks up on Space, moves a cell per arrow key, and drops on Space (Escape cancels). The first tile a moved tile lands on takes its old cell when it fits there; anything else it covers is pushed down, and the grid then compacts upward. The menu moves a tile up, down, to the start or to the end in reading order.
- **Sizes are presets**, not free resizing: `sm` 1×1, `md` 2×1, `lg` 2×2, `wide` 4×1 and `tall` 1×2 (columns × rows, `tileSizes`), clamped to the grid. A tile's `sizes` lists the ones its menu offers; the first is its size when the layout has no entry for it.
- **Columns.** `columns` is a count per breakpoint, read from the grid's own width (`{ sm: 2, md: 4, lg: 6 }` by default, one column below `sm`), or a fixed number. The layout is stored at the widest count. A narrower grid repacks the tiles in reading order, and there the handle and menu reorder tiles rather than move them in two dimensions, so editing on a phone doesn't scramble the desktop layout.
- **Reading order is DOM order.** Tiles render top to bottom, then start to end, after every change, so Tab order and a screen reader's order always match what is on screen. Each tile is a `section` named by its heading (`headingLevel`, `h2` by default), and every pick-up, move, drop, resize, removal and reset is announced in one polite live region (`announcements`).

## Table of contents

`TableOfContents` is an "On this page" `<nav>` for a long page. Point `container` at the element whose headings to list (`Heading` gives them stable ids), or pass `entries` yourself. `levels` picks the heading levels (default `[2, 3]`), and deeper levels nest under shallower ones.

```svelte
<div class="flex items-start gap-8">
  <article id="guide">…</article>
  <TableOfContents container="#guide" sticky offset={64} class="w-56 shrink-0" />
</div>
```

The links are plain `#id` hrefs, so they work without scripts. With scripts, a click scrolls to the section (without smoothing under reduced motion), moves focus to its heading so a keyboard or screen reader user's position follows, and replaces the URL hash without a new history entry. SvelteKit warns about direct `history` calls, so pass its `replaceState`:

```svelte
<script lang="ts">
  import { replaceState } from '$app/navigation';
  import { page } from '$app/state';
</script>

<TableOfContents container="#guide" replaceHash={(hash) => replaceState(hash, page.state)} />
```

The section being read is marked `aria-current="location"`, with a border and a heavier weight, from an `IntersectionObserver`. It is never announced, because a live region would speak on every scroll. Under a sticky header, set `offset` to its height: targets get a matching `scroll-margin-top`, and the spy ignores the band the header covers. Below `collapseBelow` (default `'lg'`) the list folds into a closed `Disclosure`; `false` keeps it open at every width.

## Site navigation with panels

`NavigationMenu` is for a site with more destinations than fit in a flat row: top-level entries that are links, or that open a panel of links ("Plants" opening Trees, Shrubs, Bulbs). It is the APG disclosure navigation pattern on bits-ui's `NavigationMenu`, not an application menu: its links stay links and Tab walks every one, where a `DropdownMenu` would turn them into menu items a screen reader announces as actions. Render it in `Navbar`'s `center` snippet, and the same `sections` with `orientation="vertical"` (a `Disclosure` per section) in its `menu` snippet:

```svelte
<Navbar label="Primary">
  {#snippet start()}<a href="/" rel="home">Garden guide</a>{/snippet}
  {#snippet center()}<NavigationMenu {sections} />{/snippet}
  {#snippet menu()}<NavigationMenu {sections} orientation="vertical" />{/snippet}
</Navbar>
```

Inside `Navbar`, omit `label`: the `Navbar` already names the `<nav>`. Links resolve through the components context, the current page's link is `aria-current="page"`, and the trigger of the section holding it is `aria-current="true"`. A `panel` snippet replaces a section's link list, for a featured card beside the links. It loads bits-ui's navigation-menu runtime (about 11 KB gzip with the component, measured from the Storybook chunk), so it sits on every page of an app that puts it in the root layout; that is the app's choice, and nothing else in the library imports it.
