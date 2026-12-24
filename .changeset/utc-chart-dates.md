---
'@thomasfosterau/charts': patch
---

A temporal value or scale domain with a time but no offset, such as `2026-01-02T09:00`, is read as UTC. It was read in the machine's own time zone, so the same chart could differ between a server and a browser. Values with an offset, dates alone and epoch milliseconds are unchanged.
