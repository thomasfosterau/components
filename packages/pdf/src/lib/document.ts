import type { PDFDocumentProxy, PDFPageProxy, PageViewport } from 'pdfjs-dist';
import type { StructTreeNode, TextContent } from 'pdfjs-dist/types/src/display/api';

/** What `PdfViewer` opens: a URL, the bytes, or a `Blob` such as an uploaded `File`. */
export type PdfSource = string | ArrayBuffer | Blob;

/** A scale (`1` is 100%) or a fit to the document area. */
export type PdfZoom = number | 'page-width' | 'page-fit' | 'auto';

/** CSS pixels per PDF point: PDF space is 72 dpi, CSS 96. */
export const CSS_UNITS = 96 / 72;

/** The scales the zoom buttons step through. */
const ZOOM_STEPS: readonly number[] = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;

export interface Size {
  readonly width: number;
  readonly height: number;
}

const clamp = (value: number): number => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

/**
 * The scale for `zoom`, for a page of `page` points shown in a `view` of CSS
 * pixels with `gap` pixels around each page.
 */
export function zoomScale(zoom: PdfZoom, page: Size, view: Size, gap = 16): number {
  if (typeof zoom === 'number') {
    return clamp(zoom);
  }
  const width = (view.width - gap * 2) / (page.width * CSS_UNITS);
  const height = (view.height - gap * 2) / (page.height * CSS_UNITS);
  const fit = {
    'page-width': width,
    'page-fit': Math.min(width, height),
    auto: Math.min(1, width),
  }[zoom];
  return clamp(fit > 0 ? fit : 1);
}

/** The next of `ZOOM_STEPS` above (`1`) or below (`-1`) `scale`. */
export function stepZoom(scale: number, direction: 1 | -1): number {
  const steps = direction === 1 ? ZOOM_STEPS : ZOOM_STEPS.toReversed();
  return (
    steps.find((step) => (direction === 1 ? step > scale + 0.001 : step < scale - 0.001)) ??
    clamp(scale)
  );
}

/** One search hit: `length` characters from `start` in text item `item` of 1-based `page`. */
export interface Match {
  readonly page: number;
  readonly item: number;
  readonly start: number;
  readonly length: number;
}

/**
 * Case-insensitive hits for `query` in each page's text items, in reading
 * order. A hit lies within one item: the text layer marks one span at a time.
 */
export function findMatches(
  pages: readonly (readonly string[])[],
  query: string,
): readonly Match[] {
  const needle = query.trim().toLocaleLowerCase();
  if (needle === '') {
    return [];
  }
  return pages.flatMap((items, index) =>
    items.flatMap((text, item) => {
      const haystack = text.toLocaleLowerCase();
      const hits: Match[] = [];
      for (
        let start = haystack.indexOf(needle);
        start !== -1;
        start = haystack.indexOf(needle, start + needle.length)
      ) {
        hits.push({ page: index + 1, item, start, length: needle.length });
      }
      return hits;
    }),
  );
}

/** The strings of a page's text items, in the order the text layer renders them. */
export const itemStrings = (content: TextContent): readonly string[] =>
  content.items.flatMap((item) => ('str' in item ? [item.str] : []));

/** What a structure element adds to the text layer's marked content. */
export interface Semantics {
  readonly role: 'heading' | 'img';
  readonly level?: number;
  readonly label?: string;
}

const semanticsOf = (node: StructTreeNode): Semantics | undefined => {
  const heading = /^H([1-6])?$/.exec(node.role);
  if (heading) {
    return { role: 'heading', level: Number(heading[1] ?? 2) };
  }
  // pdf.js adds a figure's `Alt` entry, though its typings leave it out.
  const { alt } = node as StructTreeNode & { readonly alt?: string };
  if (node.role === 'Figure' && alt) {
    return { role: 'img', label: alt };
  }
  return undefined;
};

/**
 * Headings and figures with alt text from a tagged PDF's structure tree, keyed
 * by the marked-content id the text layer gives each span.
 */
export function structSemantics(
  tree: StructTreeNode | null | undefined,
): ReadonlyMap<string, Semantics> {
  const found = new Map<string, Semantics>();
  const walk = (node: StructTreeNode, inherited: Semantics | undefined): void => {
    const own = semanticsOf(node) ?? inherited;
    for (const child of node.children) {
      if ('role' in child) {
        walk(child, own);
      } else if (own && child.type === 'content') {
        found.set(child.id, own);
      }
    }
  };
  if (tree) {
    walk(tree, undefined);
  }
  return found;
}

/** Gives each marked-content span under `container` its structure role. */
export function applySemantics(
  container: HTMLElement,
  semantics: ReadonlyMap<string, Semantics>,
): void {
  for (const [id, { role, level, label }] of semantics) {
    const element = container.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
    if (!element) {
      continue;
    }
    element.setAttribute('role', role);
    if (level !== undefined) {
      element.setAttribute('aria-level', String(level));
    }
    if (label !== undefined) {
      element.setAttribute('aria-label', label);
    }
  }
}

/** The 1-based page a link or outline destination points at. */
async function destinationPage(doc: PDFDocumentProxy, dest: unknown): Promise<number | undefined> {
  const explicit = typeof dest === 'string' ? await doc.getDestination(dest) : dest;
  if (!Array.isArray(explicit)) {
    return undefined;
  }
  const [target] = explicit as unknown[];
  if (typeof target === 'number') {
    return target + 1;
  }
  if (
    target &&
    typeof target === 'object' &&
    'num' in target &&
    'gen' in target &&
    typeof target.num === 'number' &&
    typeof target.gen === 'number'
  ) {
    return (await doc.getPageIndex({ num: target.num, gen: target.gen })) + 1;
  }
  return undefined;
}

/** A bookmark, with the 1-based page it opens. */
export interface OutlineEntry {
  readonly title: string;
  readonly page: number | undefined;
  readonly children: readonly OutlineEntry[];
}

interface RawOutline {
  readonly title: string;
  readonly dest: unknown;
  readonly items: readonly RawOutline[];
}

/** The document's bookmarks, with their pages resolved. */
export async function readOutline(doc: PDFDocumentProxy): Promise<readonly OutlineEntry[]> {
  const resolve = async (items: readonly RawOutline[]): Promise<OutlineEntry[]> =>
    Promise.all(
      items.map(async ({ title, dest, items: children }) => ({
        title,
        page: await destinationPage(doc, dest),
        children: await resolve(children),
      })),
    );
  return resolve((await doc.getOutline()) ?? []);
}

/** A link annotation, placed in the page's CSS pixels. */
export interface PageLink {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly href: string | undefined;
  readonly page: number | undefined;
}

interface LinkAnnotation {
  readonly subtype: string;
  readonly rect: readonly number[];
  readonly url?: string;
  readonly dest?: unknown;
}

const viewportPoint = (viewport: PageViewport, x: number, y: number): readonly [number, number] => {
  const point: readonly unknown[] = viewport.convertToViewportPoint(x, y);
  return [Number(point[0] ?? 0), Number(point[1] ?? 0)];
};

/** The page's links, external and internal, in reading order. */
export async function pageLinks(
  doc: PDFDocumentProxy,
  page: PDFPageProxy,
  viewport: PageViewport,
): Promise<readonly PageLink[]> {
  const annotations = (await page.getAnnotations()) as readonly LinkAnnotation[];
  const links = annotations.filter((annotation) => annotation.subtype === 'Link');
  return Promise.all(
    links.map(async ({ rect, url, dest }) => {
      const [left = 0, bottom = 0, right = 0, top = 0] = rect;
      const [x1, y1] = viewportPoint(viewport, left, bottom);
      const [x2, y2] = viewportPoint(viewport, right, top);
      return {
        left: Math.min(x1, x2),
        top: Math.min(y1, y2),
        width: Math.abs(x2 - x1),
        height: Math.abs(y2 - y1),
        href: url,
        page: url === undefined ? await destinationPage(doc, dest) : undefined,
      };
    }),
  );
}

const linkSchemes: ReadonlySet<string> = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * A document's link target when it is an absolute `http:`, `https:`,
 * `mailto:` or `tel:` URL; a document is untrusted, so anything else
 * (`javascript:`, `file:`, a relative path) is no link at all.
 */
export function safeHref(url: string | undefined): string | undefined {
  if (url === undefined || !URL.canParse(url)) {
    return undefined;
  }
  const parsed = new URL(url);
  return linkSchemes.has(parsed.protocol) ? parsed.href : undefined;
}
