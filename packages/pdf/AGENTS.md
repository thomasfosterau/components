# @thomasfosterau/components-pdf

An accessible PDF viewer on pdf.js. It is its own package because `pdfjs-dist` is its required peer.

## Boundary

- Imports nothing from `@thomasfosterau/components`: the core's toolbar and tree are on its root barrel, which packages may not import. The viewer's own controls are native elements with daisyUI classes.
- Never imports the pdf.js worker: `?url` is bundler syntax, so the app passes `workerSrc`. Tests and stories do that import.

## Invariants

- `load.ts` and `render.ts` import `pdfjs-dist` at run time, and only dynamically, so nothing loads pdf.js until a viewer opens a document, and never on the server. Everything else imports its types only.
- The text layer is the accessible content: every page is a `group` named "Page n of t", its canvas is `aria-hidden`, and the struct tree's headings and figures are mapped onto the text layer's marked-content spans (`document.ts`). Other tags (lists, tables) are not mapped yet.
- Layout the geometry depends on (the scroller, page boxes, the text layer) is in scoped `<style>` or inline styles, not Tailwind classes: the browser suite loads no Tailwind.
- `src/lib/index.ts` is the only entry point.

## Testing

`tests/PdfViewer.test.ts` renders the fixtures in `tests/fixtures/` with the real pdf.js and worker. `make-fixtures.py` (reportlab and pypdf) regenerates them: a tagged three-page report, an image-only scan, and a document whose password is `basil`.
