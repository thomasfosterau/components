---
'@thomasfosterau/components': minor
---

`EntityForm` (`@thomasfosterau/components/entity-form`) builds its store with effect-forms' `createForm`, so it no longer depends on the store's internal state shape. The optional peer `@thomasfosterau/effect-forms-svelte` must now be `^0.11.0`, the first release that types a definition's `createInput` and `updateInput` as form schemas. Upgrade it if you use this entry.
