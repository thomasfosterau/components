# PdfViewer

## The worker

pdf.js parses documents in a web worker. The viewer never imports it, because how to get a worker's URL depends on the bundler. In Vite:

```ts
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
```

Pass the same URL to every viewer on the page.

## Sources

`src` is a URL, an `ArrayBuffer` or a `Blob` (an uploaded `File`, say). A cross-origin URL needs CORS headers. Changing `src` closes the old document and opens the new one.

## Zoom and pages

`zoom` is a scale (`1` is 100%, at CSS pixels, as pdf.js's own viewer does) or a fit: `'page-width'` (the default), `'page-fit'` or `'auto'` (page width, never above 100%). `page` is the 1-based page in view. Both are bindable.

## Accessibility

- The viewer is a region named by `title`, else the document's own title. Its document area is a focusable `document` that scrolls with the keyboard; N or J moves to the next page and P or K to the previous one.
- Each page is a `group` named "Page n of t". The canvas is hidden from assistive technology: the text layer over it is the content, selectable and searchable.
- In a tagged PDF, headings (`H1` to `H6`, `H`) become headings at their level and figures with alternative text become images. Other structure (lists, tables) is not mapped yet.
- A document with no text layer, such as a scan, says so in a status message.
- The toolbar is one tab stop; the arrow keys, Home and End move between its controls. The match count is a status message.
- Search marks hits with `<mark>`, the current one with an outline that survives forced colours.

## Passwords

An encrypted document asks `onPassword(retry)` for its password; `retry` is true after a wrong one, and returning `undefined` gives up. Without `onPassword` the viewer shows its own password form.

## Strings

Every string has an English default; pass any of them in `labels`.
