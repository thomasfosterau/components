/**
 * layout — page chrome: the landmarks a page is assembled from, and the
 * blocks that sit inside them.
 *
 * The family is structure, never copy. Every one of these takes the app's
 * content as snippets and owns only the element that carries the semantics —
 * the `<main>` a reader jumps to, the named `<nav>`s, the `banner` and
 * `contentinfo` at the two ends of the page, the `<section aria-labelledby>`
 * a long page is cut into. Import from the package barrel rather than from
 * here.
 *
 * Optional props are declared `T | undefined` for the reason `ui/`'s are: the
 * workspace compiles with `exactOptionalPropertyTypes`, under which `prop?: T`
 * rejects an explicitly passed `undefined` and a caller cannot forward its own
 * optional prop straight through.
 *
 * @module
 */

export { default as AppShell } from './AppShell.svelte';
export { default as BackToTop } from './BackToTop.svelte';
export { default as BottomNav } from './BottomNav.svelte';
export { default as BottomNavItem } from './BottomNavItem.svelte';
export { default as Breadcrumbs } from './Breadcrumbs.svelte';
export { default as Cluster } from './Cluster.svelte';
export { default as DashboardGrid } from './DashboardGrid.svelte';
export { default as DetailLayout } from './DetailLayout.svelte';
export { default as FilterBar } from './FilterBar.svelte';
export { default as Fits } from './Fits.svelte';
export { default as Footer } from './Footer.svelte';
export { default as Grid } from './Grid.svelte';
export { default as HStack } from './HStack.svelte';
export { default as Hero } from './Hero.svelte';
export { default as ListDetailLayout } from './ListDetailLayout.svelte';
export { default as Main } from './Main.svelte';
export { default as SkipLink } from './SkipLink.svelte';
export { default as Navbar } from './Navbar.svelte';
export { default as NavigationMenu } from './NavigationMenu.svelte';
export { default as NavigationRail } from './NavigationRail.svelte';
export { default as NavigationStack } from './NavigationStack.svelte';
export { default as PageHeader } from './PageHeader.svelte';
export { default as ScrollRegion } from './ScrollRegion.svelte';
export { default as Section } from './Section.svelte';
export { default as Sidebar } from './Sidebar.svelte';
export { default as Spacer } from './Spacer.svelte';
export { default as StackPage } from './StackPage.svelte';
export { default as Splitter } from './Splitter.svelte';
export { default as SupportingPane } from './SupportingPane.svelte';
export { default as TableOfContents } from './TableOfContents.svelte';
export { default as TabCard } from './TabCard.svelte';
export { default as TabOverview } from './TabOverview.svelte';
export { default as TabSwitcherBar, type TabShortcuts } from './TabSwitcherBar.svelte';
export { default as Tabs } from './Tabs.svelte';
export { default as VStack } from './VStack.svelte';

export type { ExpandedAt, MediumAt, NavBreakpoints, NavDestination } from './nav-destination.ts';
export {
  defaultDashboardAnnouncements,
  tileSizes,
  type DashboardAnnouncements,
  type DashboardColumns,
  type DashboardTile,
  type TileLayout,
  type TileSize,
} from './dashboard.ts';
export * from './space.ts';
export * from './table-of-contents.ts';
export * from './types.ts';
export { canZoom, TAB_ZOOM_NAME, withTabZoom, type AppTabCard } from './app-tabs.ts';
export {
  createNavigationStack,
  getNavigationStack,
  NavigationStackState,
  type NavigationDirection,
  type StackNavigation,
} from './stack-direction.svelte.ts';
