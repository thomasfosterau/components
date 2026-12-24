import type { PDFDocumentProxy, PDFPageProxy, PageViewport } from 'pdfjs-dist';
import {
  applySemantics,
  CSS_UNITS,
  itemStrings,
  pageLinks,
  structSemantics,
  type PageLink,
} from './document.ts';

export interface RenderedPage {
  readonly spans: readonly HTMLElement[];
  readonly links: readonly PageLink[];
}

export interface RenderTarget {
  readonly canvas: HTMLCanvasElement;
  readonly textLayer: HTMLElement;
}

/**
 * Draws page `number` at `scale` onto the canvas and builds its text layer
 * (with the structure tree's headings and figures). `signal` aborts both.
 */
export async function renderPage(
  doc: PDFDocumentProxy,
  number: number,
  scale: number,
  { canvas, textLayer }: RenderTarget,
  signal: AbortSignal,
): Promise<RenderedPage | undefined> {
  const { TextLayer } = await import('pdfjs-dist');
  const page = await doc.getPage(number);
  const viewport = page.getViewport({ scale: scale * CSS_UNITS });
  const ratio = globalThis.devicePixelRatio || 1;
  canvas.width = Math.floor(viewport.width * ratio);
  canvas.height = Math.floor(viewport.height * ratio);
  const drawing = page.render({
    canvas,
    viewport,
    transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
  });
  const text = new TextLayer({
    textContentSource: page.streamTextContent({ includeMarkedContent: true }),
    container: textLayer,
    viewport,
  });
  const cancel = (): void => {
    drawing.cancel();
    text.cancel();
  };
  signal.addEventListener('abort', cancel, { once: true });
  textLayer.replaceChildren();
  try {
    await Promise.all([drawing.promise, text.render()]);
    applySemantics(textLayer, structSemantics(await page.getStructTree()));
    return { spans: text.textDivs, links: await pageLinks(doc, page, viewport) };
  } catch (error) {
    if (signal.aborted) {
      return undefined;
    }
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}

/** Draws page `number` as a thumbnail `width` CSS pixels wide. */
export async function renderThumbnail(
  doc: PDFDocumentProxy,
  number: number,
  width: number,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
): Promise<void> {
  const page: PDFPageProxy = await doc.getPage(number);
  const base: PageViewport = page.getViewport({ scale: 1 });
  const ratio = globalThis.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale: (width / base.width) * ratio });
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const drawing = page.render({ canvas, viewport });
  signal.addEventListener('abort', () => drawing.cancel(), { once: true });
  await drawing.promise.catch((error: unknown) => {
    if (!signal.aborted) {
      throw error;
    }
  });
}

/** Every page's size in PDF points, for laying pages out before they draw. */
export async function pageSizes(
  doc: PDFDocumentProxy,
): Promise<readonly { width: number; height: number }[]> {
  return Promise.all(
    Array.from({ length: doc.numPages }, async (_, index) => {
      const { width, height } = (await doc.getPage(index + 1)).getViewport({ scale: 1 });
      return { width, height };
    }),
  );
}

/** Every page's text items, for search and the no-text notice. */
export async function pageTexts(doc: PDFDocumentProxy): Promise<readonly (readonly string[])[]> {
  return Promise.all(
    Array.from({ length: doc.numPages }, async (_, index) =>
      itemStrings(await (await doc.getPage(index + 1)).getTextContent()),
    ),
  );
}
