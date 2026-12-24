# @thomasfosterau/components-pdf

An accessible PDF viewer for Svelte 5 on [pdf.js](https://mozilla.github.io/pdf.js/): pages with a selectable text layer, zoom, page navigation, search, bookmarks, thumbnails, download and print.

It is a separate package so that an application that shows no PDF never installs `pdfjs-dist`.

## Install

```sh
pnpm add @thomasfosterau/components-pdf pdfjs-dist
```

`pdfjs-dist` (`^6.5.438`) is a required peer, loaded only when a viewer opens a document. Add this package's `dist/` to Tailwind's `@source` beside the core library's. The worker and the accessibility model are in the [guide](https://github.com/thomasfosterau/components/blob/trunk/packages/pdf/docs/viewer.md).

## Example

```svelte
<script lang="ts">
  import { PdfViewer } from '@thomasfosterau/components-pdf';
  import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
</script>

<PdfViewer src="/plans/garden.pdf" {workerSrc} class="h-[80vh]" />
```

## Exports

| Export | What it is |
| --- | --- |
| `PdfViewer` | The viewer. Props and ARIA are in its doc comment. |
| `PdfSource`, `PdfZoom`, `PdfLabels`, `PasswordHandler`, `Match`, `OutlineEntry` | Its types |
