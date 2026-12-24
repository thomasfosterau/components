import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PdfSource } from './document.ts';

/** The file name to save `src` under. */
export function fileName(src: PdfSource, title: string | undefined): string {
  if (src instanceof File && src.name !== '') {
    return src.name;
  }
  if (typeof src === 'string') {
    const last = src.split(/[?#]/)[0]?.split('/').at(-1);
    if (last && last.toLowerCase().endsWith('.pdf')) {
      return decodeURIComponent(last);
    }
  }
  return `${title?.trim() || 'document'}.pdf`;
}

const blobUrl = async (doc: PDFDocumentProxy): Promise<string> =>
  URL.createObjectURL(new Blob([new Uint8Array(await doc.getData())], { type: 'application/pdf' }));

/** Saves the document's bytes as `name`. */
export async function downloadDocument(doc: PDFDocumentProxy, name: string): Promise<void> {
  const url = await blobUrl(doc);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Prints the document through the browser's own PDF handling, in a hidden frame. */
export async function printDocument(doc: PDFDocumentProxy): Promise<void> {
  const url = await blobUrl(doc);
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.src = url;
  frame.addEventListener('load', () => {
    frame.contentWindow?.print();
    setTimeout(() => {
      frame.remove();
      URL.revokeObjectURL(url);
    }, 60_000);
  });
  document.body.append(frame);
}

/** The page a key on the document area moves to: n, j or p, k; `undefined` for any other key. */
export function pageForKey(event: KeyboardEvent, page: number, total: number): number | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return undefined;
  }
  const step = { n: 1, j: 1, p: -1, k: -1 }[event.key.toLowerCase()];
  return step === undefined ? undefined : Math.min(total, Math.max(1, page + step));
}
