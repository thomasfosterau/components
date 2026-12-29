# Content: infobox, formatting, links and media

Each component's props, defaults, snippets and ARIA contract are in its doc comments, so they show on hover in your editor and in the generated `.d.ts`; this guide covers what a doc comment cannot: how the family fits together, which component to choose, and worked examples.

## Infobox

One family, two ways to fill it. Composed primitives (`InfoboxHeader`, `InfoboxImage`, `InfoboxSection`, `InfoboxRow`) let a page build bespoke markup; a typed `rows` convenience on `Infobox` itself lets a page instead hand over a `$derived<InfoboxRowSpec[]>` built from sparse entity attributes — both render through the same primitives, so a fix to row layout lands once.

`InfoboxRowSpec` is a discriminated union on `kind`, and each member is exported on its own:

| Type | Shape | Skipped when |
| --- | --- | --- |
| `InfoboxFactRow` | `{ kind: 'fact', label, value: string \| number \| undefined }` — one identifying fact | `value` is `undefined` or `''` |
| `InfoboxLinkRow` | `{ kind: 'link', label, text, href: string \| undefined, external? }` — one named link with its own visible text | `href` is `undefined` or `''` |
| `InfoboxLinksRow` | `{ kind: 'links', label, links: readonly InfoboxLinkEntry[] \| undefined }` — a relationship rendered as several links (`InfoboxLinkEntry` is `{ label, href }`) | `links` is `undefined` or empty |
| `InfoboxImageRow` | `{ kind: 'image', ...InfoboxImageSpec }` — the identifying picture, rendered above the `<dl>` as an `InfoboxImage` | `src` is `''` |
| `InfoboxCustomRow` | `{ kind: 'custom', label, content: Snippet<[]> }` — arbitrary markup as the value | never |

`InfoboxImageSpec` (`{ src, alt, caption?, width?, height?, eager? }`) is also what `Infobox`'s `image` prop takes. `infoboxRowIsPresent(row): boolean` is the "skipped when" column as a function — the one definition of an empty row that `Infobox` filters `rows` with.

```svelte
<script lang="ts">
  import {
    Infobox,
    InfoboxSection,
    InfoboxRow,
    type InfoboxRowSpec,
  } from '@thomasfosterau/components';
</script>

<!-- Typed rows — same primitives, one array. -->
<script lang="ts">
  const rows: InfoboxRowSpec[] = [
    { kind: 'image', src: taxon.imageUrl, alt: taxon.name, eager: true },
    { kind: 'fact', label: 'Family', value: taxon.family },
    {
      kind: 'links',
      label: 'Synonyms',
      links: taxon.synonyms.map((s) => ({ label: s.name, href: s.href })),
    },
  ];
</script>

<!-- Composed. -->
<Infobox title="Solanum lycopersicum" subtitle="Tomato">
  <InfoboxSection title="Classification">
    <InfoboxRow label="Family" value="Solanaceae" />
    <InfoboxRow label="Genus" href="/taxa/solanum" value="Solanum" />
    <!-- Renders nothing at all — the row is simply absent. -->
    <InfoboxRow label="Frost tolerance" />
  </InfoboxSection>
</Infobox>
<Infobox title={taxon.name} {rows} />
```

## Formatting

Locale-aware rendering of dates, numbers, lists, relative time and search-result highlighting. Every `Intl` constructor reads `locales`, then falls back to `getComponentsContext().locale()`.

```svelte
<DateTime value={post.publishedAt} dateStyle="long" />
<NumberFormat value={price} style="currency" currency="AUD" />
<p>
  <FormatList items={tags}>
    {#snippet children(tag)}<Badge>{tag}</Badge>{/snippet}
  </FormatList>
</p>
<RelativeTime value={comment.createdAt} />
<Year value={book.yearPublished} itemprop="datePublished" />
<p><Highlight text={result.title} query={searchQuery} /></p>
```

`formatBytes(bytes, options?, locales?)` is the same formatting as a string, for messages such as an upload limit (`FileInput`'s default `tooLargeMessage` uses it); `scaleBytes` returns the chosen unit and amount, and `formatExactBytes` the count written out ("4,200,000 bytes"). A unit is chosen by its unrounded value and promoted when rounding reaches the next one: 999 bytes is "999 bytes", 999,950 is "1 MB", never "1,000 kB".

## Links

## links

```svelte
<EmailLink email="hello@thomasfoster.au" subject="Question about your garden">
  {#snippet children()}Contact us{/snippet}
</EmailLink>
<ContextLinks links={[{ href: `/taxa/${taxon.id}`, label: taxon.name }]} />
```

## Media

```svelte
<Image id={photo.id} alt="Tomato seedlings in early spring" width={1280} height={720} />
<Video
  hlsUrl={video.hlsUrl}
  posterUrl={video.posterUrl}
  title="Spring garden tour"
  onReady={attachHlsJs}
/>
<Figure caption="A row of tomato seedlings"><img src={photo.src} alt="Tomato seedlings" /></Figure>
<Carousel items={photos} label="Photos of Bed 4" autoplay={6000}>
  {#snippet slide(photo)}<Image id={photo.id} alt={photo.alt} width={1280} height={720} />{/snippet}
</Carousel>
<ImageCompare
  aria-label="Bed 4, March and November"
  beforeLabel="March"
  afterLabel="November"
  bind:value
>
  {#snippet before()}
    <Image id={march.id} alt="Bed 4 in March" width={1280} height={720} />
  {/snippet}
  {#snippet after()}
    <Image id={november.id} alt="Bed 4 in November" width={1280} height={720} />
  {/snippet}
</ImageCompare>
```

While it loads, an `Image` can show a `placeholder` painted as the `<img>`'s own background, so it is server-rendered and needs no extra element: `{ kind: 'lqip', src, color? }` (a tiny preview, usually a `data:` URI from your pipeline), `{ kind: 'color', value }`, or `'skeleton'`. `thumbHashPlaceholder(hash)` turns a base64 [ThumbHash](https://evanw.github.io/thumbhash/) into an `lqip` placeholder, on the server or the client; it lives in its own module, so an app that never calls it doesn't ship the decoder. Without a placeholder the image fades in once loaded (`fade`, on by default, never animating under reduced motion). When it fails, the default fallback keeps the alt text visible with `errorLabel` and, with `retryable`, a Retry button that re-requests a same-origin URL with a `retry` query; pass `fallback` (given `{ retry }`) to draw your own. `bind:phase` reads `'loading'`, `'loaded'` or `'error'`.

```svelte
<Image
  src={photo.url}
  alt={photo.alt}
  width={1280}
  height={720}
  placeholder={thumbHashPlaceholder(photo.thumbhash)}
  retryable
/>
```

`ImageCompare`'s divider is a slider (`role="slider"`, named by `sliderLabel`), so it takes the arrow, Page, Home and End keys and announces `valueText(value)`; name the whole comparison with `aria-label`. Both images keep their own `alt`. `dir="rtl"` puts the leading image on the right.

`MockupBrowser`, `MockupPhone` and `MockupWindow` draw a device around a screenshot or a live demo, for a landing page. The frame is decoration: `MockupBrowser`'s `url` is hidden text in the address bar, never an input, so a URL that matters belongs in the screenshot's `alt` or a `Figure` caption. Content inside keeps its own semantics, and a live demo stays operable. `MockupPhone` paints daisyUI's frame in theme tokens rather than its fixed black and grey.

```svelte
<MockupBrowser url="garden.example/beds/4">
  <Image src={screenshot.url} alt="The garden planner, showing Bed 4" width={1280} height={720} />
</MockupBrowser>
<MockupPhone>
  <Image src={phone.url} alt="The planner on a phone, showing Bed 4" width={390} height={844} />
</MockupPhone>
```

`Lightbox` opens an image, or a set, full screen on the native `<dialog>`. Give it `thumbnails` for a list of "View {alt}" buttons that open it, or bind `index` and set it yourself (`undefined` is closed). Every image needs `alt`, which the live region also reads ("Image 3 of 12: …"). ←/→ move between images and Home/End go to the ends, but **while zoomed the arrow keys pan instead**, and Escape resets the zoom before a second Escape closes. Pinch, Ctrl+wheel, double-click, swipe and swipe-down-to-close each have a button or key, and the zoom transition is off under `prefers-reduced-motion`.

```svelte
<Lightbox images={photos} thumbnails aria-label="Photos of Bed 4" />
```

`AudioPlayer` puts themed controls over a native `<audio>`, so media keys, lock-screen controls and AirPlay keep working. It has play/pause, a seek slider with elapsed and remaining time, ±`skip` seconds, a speed menu (`rates`), mute and, where the platform allows it (not iOS), volume. Play and mute are toggle buttons whose names stay the same while `aria-pressed` reports their state. The seek slider's arrows move five seconds, and its spoken value is the long form ("1 minute, 5 seconds of 3 minutes"), updated on interaction and pause rather than on every tick. While focus is inside the player, Space or K plays and pauses, J and L skip, and M mutes. While it is playing, the title, artist and artwork go to the Media Session. `currentTime` and `paused` are bindable, and `compact` gives a single row. Prerecorded audio needs a text alternative (WCAG 1.2.1): pass `transcript`, and it is shown in a disclosure under the player.

```svelte
<AudioPlayer src={clip.url} title="Blackbird song" artist="Turdus merula" artwork={clip.photo}>
  {#snippet transcript()}
    <p>A blackbird sings from a rooftop at dusk, about twenty seconds.</p>
  {/snippet}
</AudioPlayer>
```

A daisyUI mask on an `Image` needs no prop: pass it as `class`, from the `maskShape` table so Tailwind sees it (`<Image class={maskShape.hexagon} … />`). Never mask a focusable element; the mask clips its focus ring.

`Embed` is a click-to-load facade for a third-party iframe: a poster, one button and a link to the content on the provider's site, with nothing requested from the provider until the button is pressed (preconnect hints go in on hover or focus). Pressing it swaps in the iframe, autoplaying a video, and moves focus into it; `eager` loads it at once without autoplay. `provider` is `youtube` (on `youtube-nocookie.com`), `vimeo` (`dnt=1`), `google-maps` (the map's embed URL as `id`) or `generic` (an `https:` URL whose origin is in `allowedOrigins`); `embedSource(provider, id, options)` is that mapping as data, returning `undefined` for anything the provider doesn't embed. `consent={{ granted, grant }}` gates loading on a consent category your app tracks: until it is granted, the button reads "Allow YouTube content and play" and calls `grant` before loading.

```svelte
<Embed provider="youtube" id="dQw4w9WgXcQ" title="Planting garlic" start={30} />
<Embed
  provider="google-maps"
  id={mapEmbedUrl}
  title="The community garden"
  aspect={4 / 3}
  consent={{ granted: consent.has('marketing'), grant: () => consent.grant('marketing') }}
/>
```

`YouTubePlayer` is that YouTube embed with the player under your control. Bind `paused`, `currentTime`, `volume` (0 to 1), `muted` and `playbackRate` to read them as the video plays and write them to play, pause, seek or change the sound; `duration`, `playerState` and `ready` are read-only, and `onReady`, `onStateChange`, `onEnded` and `onError` report the rest. `bind:this` also gives `play()`, `pause()`, `seek(seconds)` and `stop()`. It takes `Embed`'s facade props (`poster`, `aspect`, `consent`, `eager` and the labels), plus `start`, `end`, `loop`, `captions`, `language` (the context's locale otherwise) and `controls` (keep YouTube's unless you render your own). It speaks the IFrame Player API's message protocol itself rather than loading YouTube's `iframe_api` script, which can't carry a subresource-integrity hash, so nothing from YouTube runs in your page. It accepts messages only from its own iframe on `youtube-nocookie.com`, posts commands only to that origin, and sandboxes the iframe so it can't navigate your page. Values written before the player is ready are applied once it is: `bind:paused={false}` plays as soon as it can. If your app sends a Content Security Policy, allow `frame-src https://www.youtube-nocookie.com` and `img-src https://i.ytimg.com`.

```svelte
<YouTubePlayer
  id="dQw4w9WgXcQ"
  title="Planting garlic"
  bind:paused
  bind:currentTime
  bind:duration
  onEnded={next}
/>
<button onclick={() => (currentTime = 95)}>Skip to planting</button>
```

### QR codes

`QRCode`, from its own entry `@thomasfosterau/components/qr` (the encoder, a vendored copy of Nayuki's MIT-licensed `qrcodegen`, is large), draws a value as one SVG `<path>`. The SVG is an image named "QR code for …" (`label`), and a URL value is also a real link, visually hidden unless `showValue`, so the camera is never the only way in. The tile is always the light theme, because scanners need dark modules on a light ground. `ecc` defaults to `'M'`, and a `logo` (decorative, about 5% of the area) raises it to at least `'Q'`. `downloadable` adds a button that saves a standalone SVG. `status="expired"` blurs the code, names it "Expired QR code" and offers Refresh (`onRefresh`), for a sign-in handoff. `drawQr(value, ecc, margin)` is the encoding as data.

```svelte
<script lang="ts">
  import { QRCode } from '@thomasfosterau/components/qr';
</script>

<QRCode value={`https://garden.example/p/${plant.id}`} showValue downloadable />
```

`imageDimensions(file: Blob): Promise<ImageDimensions>` (`ImageDimensions` is `{ width, height }`, in pixels) reads an image file's intrinsic pixel size with `createImageBitmap`, in the browser, so an upload form can submit `width` / `height` with the binary (it is what `ImageInput` measures with). It rejects with `ImageDimensionsUnavailable` where there is no `createImageBitmap` (on a server), and with the browser's own error for a file that does not decode.
