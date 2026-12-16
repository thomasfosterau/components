---
'@thomasfosterau/components': patch
---

Every component that renders a caller's URL now drops an unsafe scheme (`javascript:`, `data:`, `vbscript:` and anything other than `http:`, `https:`, `mailto:` and `tel:`) the way `Link` and `MenuItem` already did. This covers `Chip`, `IconButton`, `ToolbarLink`, `FloatingActionButton`, `FabMenu`, `Steps`, `Breadcrumbs`, `BottomNav`, `NavigationRail`, `NavigationMenu`, `FilterBar`, `Tabs`, `StackPage`, `Pagination`, `TaskList`, `ContextLinks`, `AuthCard`, `Embed`, `QRCode` and the form `action` / `formaction` of `ConfirmDialog`, `ConfirmButton`, `PromptDialog`, `ConsentBanner`, `ConsentSettings`, `EntityForm`, `SearchForm` and `IconButton`. An unsafe link renders as text (or as the button the component would be without one); an unsafe form action is left off, so the form posts to the current page.
