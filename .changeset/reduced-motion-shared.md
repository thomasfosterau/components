---
'@thomasfosterau/components': patch
---

Every animated component now reads reduced motion from Svelte's shared `prefersReducedMotion`, so they all agree and update when the setting changes while the page is open. `NavigationProgress`, `TabsScroller`, `BackToTop`, `TableOfContents`, `PullToRefresh`, `SwipeActions`, `WheelColumn`, `Carousel` and the scroll helpers no longer read `matchMedia` once on their own.
