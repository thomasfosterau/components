# Feedback: dialogs, toasts and progress

Each component's props, defaults, snippets and ARIA contract are in its doc comments, so they show on hover in your editor and in the generated `.d.ts`; this guide covers what a doc comment cannot: how the family fits together, which component to choose, and worked examples.

Dialogs, toasts, progress — chrome around something that just happened, or is happening now. What these share is the live region and the announcement order, not the markup.

`ConfirmDialog` is an alert dialog (`role="alertdialog"`): a press outside doesn't close it, and it opens with focus on Cancel, the least destructive answer. Escape and the close button still cancel. Pass `alert` to a plain `Dialog` for any other question the reader must answer.

`Dialog` and `Drawer` take `onCloseRequest(reason)`, called before Escape, a press outside, the close button or (on a `Drawer`) a swipe closes them, with `reason` one of `'escape-key'`, `'outside-press'`, `'close-button'` or `'swipe'`. Return `false` to keep it open, say while a form has unsaved changes. Escape closes only the topmost layer, so a refused Escape in a nested dialog leaves both open, and an Escape that ends IME composition closes nothing. Setting `open` yourself skips the request.

A finger can swipe a `Drawer` back toward its edge: released past half its depth, or flicked, it asks to close with `'swipe'`, and otherwise springs back. A side drawer swipes from anywhere on it; a `top` or `bottom` one only from its title row and footer, since its body scrolls on the same axis. Form controls and anything marked `data-swipe-ignore` never start a swipe, and the panel carries `data-swiping` while it follows the finger. Mouse and pen don't drag it. `swipeable={false}` turns it off.

`Dialog`, `Drawer`, `BottomSheet`, `LeaveGuardDialog` and `Lightbox` are native `<dialog>` elements in the browser's top layer. While a modal one is open the rest of the page is inert, so anything that must stay usable over it has to be inside it. `Toaster` moves its toasts in and back by itself, and popups opened from inside, this library's or bits-ui's, render there. A popup you portal to `<body>` yourself can't be pressed until the dialog closes. A `<form method="dialog">` inside closes it.

`Dialog`'s `modal` is `true` (overlay, focus trap, scroll lock, an inert page), `'trap-focus'` (focus stays inside, but the page behind still scrolls and takes presses, with no `aria-modal`), or `false` (non-modal: focus moving to an element outside asks to close it, with reason `'focus-out'`). `closeOnOutsidePress={false}` stops a press outside closing a modal one. A dialog opened from inside another is nested: Escape and presses outside reach only the top one, the panel below carries `data-nested-open` and `--bits-dialog-nested-count`, and the top one `data-nested`, for styling the stack.

`feedback` also exports `sizes.ts` (`DialogSize`, `ToastPosition`, `BarSize`, `StatsOrientation` and their class tables `dialogSize`, `toastPosition`, `barSize`, `statsOrientation`), `consent.svelte.ts` (`createConsent`, `setConsent`, `getConsent`, `cookieStorage`, `parseConsentChoice`, `ConsentApi`, `ConsentCategory`, `ConsentChoice`, `ConsentOptions`, `ConsentStorage`, `CategoryConsent`), `dismissal.ts` (`CloseReason`, `CloseRequest`), `dialogs.ts` (`getDialogs`, `setDialogs`, `DialogsApi`, `ConfirmRequest`, `PromptRequest`, `AlertRequest`), `navigation-progress.svelte.ts` (`createNavigationProgress`, `setNavigationProgress`, `getNavigationProgress`, `NavigationProgressApi`) and `toaster.ts` (`getToaster`, `setToaster`, `Toast`, `NewToast`, `ToastTone`, `ToastAction`, `ToastOutcome`, `ToasterApi`), `toaster-relay.ts` (`createToaster`, `ToasterRelay`), plus the prop types below. `colourToken` on a `SegmentBar` segment or a `TimelineEntry` is a CSS custom-property name your theme declares — see `ui`'s `colourTokenStyle`.

| Type | What it is |
| --- | --- |
| `ConfirmForm` | `ConfirmDialog`'s `form` prop — a progressive-enhancement POST: `{ action, method?: 'POST', fields?: Record<string, string>, enhance?: (form) => void \| (() => void) }`. `fields` become hidden inputs inside the form; `enhance` is your app's own `use:enhance`. |
| `BarSegment` | One `SegmentBar` part: `{ label, fraction, colourToken?, tone? }`, `fraction` in `[0, 1]`; `tone` applies only when there is no `colourToken`. |
| `StatDelta` | `StatTile`'s change line: `{ value, unit?: 'count' \| 'percent' \| 'points', label? }`. Positive is up; with `unit: 'percent'`, `3.2` renders as `+3.2%`. |
| `TimelineEntry` | One `Timeline` entry: `{ id, label, subtitle?, start: TimelineDate, end?: TimelineDate, href?, colourToken? }`. Omit `end` for an open-ended, still-current entry; `href` resolves through the components context. |
| `TimelineDate` | One end of a span: `{ label, dateTime? }` — the display text and the machine-readable `<time datetime>` value. |

```svelte
<script lang="ts">
  import {
    Dialog,
    ConfirmDialog,
    DialogHost,
    getDialogs,
    Toaster,
    getToaster,
    LoadingBoundary,
    ProgressBar,
    Stats,
    StatTile,
    Button,
    Skeleton,
  } from '@thomasfosterau/components';
</script>

<Dialog title="Move this plant?" description="It keeps its history — only the bed changes.">
  {#snippet trigger({ props })}<Button {...props} variant="outline">Move plant</Button>{/snippet}
  <p>'Black Krim' moves from North bed to the Glasshouse.</p>
  {#snippet actions({ close })}<Button tone="primary" onclick={close}>Move it</Button>{/snippet}
</Dialog>

<ConfirmDialog title="Delete this garden?" onConfirm={() => deleteGarden(id)} redirectTo="/gardens">
  {#snippet trigger({ props })}<Button {...props} tone="error">Delete garden</Button>{/snippet}
</ConfirmDialog>

<!-- Root layout: one region and one dialog host for the whole app. -->
<Toaster position="bottom-end"><DialogHost>{@render children()}</DialogHost></Toaster>
```

**Posting from outside components.** `getToaster()` only works during a component's setup. For a sync service, a connection monitor or any other module, create a toaster with `createToaster()`, hand it to the root `<Toaster relay={toaster}>`, and post to it from anywhere: it has the same `add`, `update`, `promise`, `dismiss` and `result`. Toasts posted before the `Toaster` mounts wait and show in order once it does.

```ts
// toasts.ts
import { createToaster } from '@thomasfosterau/components';
export const toaster = createToaster();

// sync.ts
import { toaster } from './toasts.ts';
socket.addEventListener('close', () => toaster.add({ title: 'Connection lost', tone: 'error' }, 0));
```

```svelte
<!-- +layout.svelte -->
<Toaster relay={toaster}>{@render children()}</Toaster>
```

Apps built on Effect can post as a service instead: `@thomasfosterau/components/toaster-service` exports `ToasterService`, a `Context.Service` whose `add`, `update`, `dismiss` and `result` return Effects, provided with `ToasterService.layer(toaster)` over the same relay (`result` fails with `UnknownToast` for an id it never issued). That entry needs `effect` installed; nothing else does.

**Reaching the toasts.** Focus never moves into the `Toaster` by itself, so F6 moves it there while any toast shows, and F6 again returns it to where it was. Tab then reaches each toast's buttons.

**Over a dialog.** A modal `Dialog`, `Drawer` or `BottomSheet` turns off pointer events on the page and closes on a press outside it. The toast region keeps pointer events on, and a press on a toast doesn't count as outside, so a toast's action (Undo, say) can be pressed while a dialog is open, and the dialog stays open. The dialog's focus trap still holds the keyboard, so F6 reaches the toasts once it closes.

```svelte
<script lang="ts">
  // Anywhere below a Toaster.
  const toaster = getToaster();
  toaster.add({ title: 'Bed saved', tone: 'success' });
  toaster.add({ title: 'Could not save the bed', tone: 'error' }, 0); // 0 = sticky

  // One action per toast; it lives the Toaster's actionDurationMs (10 s) and pauses on hover or focus.
  async function deleteBed(bed: Bed) {
    hideBed(bed);
    const id = toaster.add({
      title: 'Bed deleted',
      action: { label: 'Undo', onAction: () => showBed(bed) },
    });
    if ((await toaster.result(id)) !== 'action') await purgeBed(bed); // 'dismissed' or 'timeout'
  }

  // A toast that follows the work: sticky while it runs, then the outcome on the usual timer.
  toaster.promise(savePlan(), {
    loading: { title: 'Saving the plan' },
    success: (beds) => ({ title: `Saved ${beds} beds` }),
    error: (reason) => ({ title: 'Could not save the plan', description: String(reason) }),
  });
  // Or change one yourself; a duration restarts its timer.
  toaster.update(id, { title: 'Bed restored', tone: 'success' }, 4_000);

  // Anywhere below a DialogHost (one in the root layout, next to the Toaster).
  const dialogs = getDialogs();
  async function onDeleteKey(bed: Bed) {
    if (
      await dialogs.confirm({ title: `Delete ${bed.name}?`, confirmLabel: 'Delete', tone: 'error' })
    )
      await deleteBed(bed);
  }
  async function rename(bed: Bed) {
    const name = await dialogs.prompt({ title: 'Rename bed', label: 'Name', value: bed.name }); // undefined when cancelled
    if (name !== undefined) await renameBed(bed, name);
  }

  // 'loading' only for a FIRST read; 'refreshing' while a re-fetch runs over content already on screen.
  const state = $derived(
    query.error
      ? 'error'
      : query.data === undefined
        ? 'loading'
        : query.pending
          ? 'refreshing'
          : 'ready',
  );
</script>

<LoadingBoundary {state} loadingLabel="Loading beds…" errorLabel="The beds didn't load.">
  {#snippet loading()}<Skeleton variant="text" lines={3} label="Loading beds" />{/snippet}
  <BedList beds={query.data} />
</LoadingBoundary>

<ProgressBar label="Seeds germinated" value={62} showValue />
<Stats aria-label="Garden summary">
  <StatTile label="Plants recorded" value={1284} delta={{ value: 46, label: 'this month' }} />
</Stats>
```

## Consent

`ConsentBanner` asks once whether the app may set optional cookies or load third-party content; `ConsentSettings` is the form on your cookie settings page where a reader changes or withdraws that choice. Both read a store you create once in the root layout and publish with `setConsent`. Storage is yours: pass `read` and `write`, or spread `cookieStorage(name)`.

```svelte
<script lang="ts">
  import {
    ConsentBanner,
    cookieStorage,
    createConsent,
    setConsent,
  } from '@thomasfosterau/components';

  const consent = setConsent(
    createConsent({
      categories: [
        { id: 'necessary', label: 'Strictly necessary cookies', required: true },
        { id: 'analytics', label: 'Analytics cookies' },
      ],
      ...cookieStorage('consent'),
    }),
  );
</script>

<ConsentBanner settingsHref="/cookies" action="/cookies">
  <p>We’d like to set analytics cookies to understand how you use the site.</p>
</ConsentBanner>
```

`cookieStorage` reads `document.cookie` in the browser only. To render the right state on the server (no banner flash for someone who already chose), read the cookie in a server `load`, pass it through `parseConsentChoice`, and give that to `read`. With `action`, the banner is a `<form method="post">` posting `consent=accept|reject`, so it works before scripts load; `ConsentSettings` with `action` posts each enabled category as `consent`.

**Gate loaders on `hasConsent`.** Nothing optional should run until the reader allows it. Start analytics in an effect, and hand an embed its category:

```svelte
<script lang="ts">
  import { Embed, getConsent } from '@thomasfosterau/components';

  const consent = getConsent();
  $effect(() => {
    if (consent.hasConsent('analytics')) startAnalytics();
  });
</script>

<Embed
  provider="youtube"
  id={videoId}
  title="Planting garlic"
  consent={consent.category('video')}
/>
```

`hasConsent` is true for a `required` category and false for any other until the reader chooses. `category(id)` is live, so the embed loads as soon as consent is granted anywhere, and activating the embed grants it.

Accept and Reject are deliberately the same button: a prominent Accept beside a buried Reject is the pattern regulators fine. The banner is a region in reading order, not a dialog, so it traps no focus and is not announced on every page.

## Progress or meter

`ProgressBar` is the completion of a task heading to done: an upload, a batch of seeds germinating. A measurement that is not "in progress" (storage used, soil moisture, a battery) is a `Meter`, which screen readers announce as a gauge rather than as something loading. `Meter` is a native `<meter>`: give it `low`, `high` and `optimum` and the platform picks good, fair or poor, drawn in the success, warning and error tokens. Colour alone never carries the threshold, so set `valueText` ("7.2 GB of 10 GB") or `showValue`. For a vertical or ring visual, its `children` snippet receives the unrounded percentage from 0 to 100; the native meter remains the accessible element and the custom visual is hidden from assistive technology. `RadialProgress` draws either as a daisyUI ring: `role="progressbar"` by default, `kind="meter"` for a measurement, and indeterminate when a progress ring has no `value`.

```svelte
<Meter
  label="Storage used"
  value={7.2}
  max={10}
  low={5}
  high={8}
  optimum={0}
  valueText="7.2 GB of 10 GB"
  showValue
/>
<RadialProgress label="Soil moisture" kind="meter" value={0.34} max={1} />
```

## Navigation progress

`NavigationProgress` is the thin bar across the top of the viewport while a client-side navigation or a long request is in flight. It shows nothing for an operation shorter than `delay` (150 ms), trickles toward the end, completes when the last operation is done, and fades. `ProgressBar` is the in-flow, determinate counterpart.

Create the store once in the root layout and wire SvelteKit's `navigating` to it. The library can't import `$app/*`, so that wiring stays in the app:

```svelte
<script lang="ts">
  import { navigating } from '$app/state';
  import { NavigationProgress, setNavigationProgress } from '@thomasfosterau/components';

  const progress = setNavigationProgress();
  $effect(() => {
    if (navigating.to === null) return;
    progress.start();
    return () => progress.done();
  });
</script>

<NavigationProgress />
```

Anything below can call `getNavigationProgress()` to show the bar for its own long request. `start()` calls are counted, so the bar completes only after a matching `done()` for each; `set(fraction)` and `increment(by)` report real progress, which the bar exposes as `aria-valuenow`. A trickle has no value, because it is not a real percentage.

The bar announces little: a polite "Loading" only when a wait outlasts the delay by a second, and `loadedLabel` at the end of such a wait when you set one. SvelteKit already announces the new page's title after a navigation, so by default the bar says nothing more. Whether to set `aria-busy` on `<main>` while loading is the app's call.
