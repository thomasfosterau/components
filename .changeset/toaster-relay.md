---
'@thomasfosterau/components': minor
---

Post toasts from outside components: `createToaster()` returns a toaster any module can post to, and `<Toaster relay={toaster}>` shows its toasts, including those posted before it mounted. A new `@thomasfosterau/components/toaster-service` entry offers the same toaster as an Effect service (`ToasterService`, `ToasterService.layer(relay)`, `UnknownToast`); `effect`, an optional peer, is required by that entry only.
