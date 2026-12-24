import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  findMatches,
  readOutline,
  type Match,
  type OutlineEntry,
  type PdfSource,
  type Size,
} from './document.ts';
import { openDocument, PasswordCancelled, type PasswordHandler } from './load.ts';
import { pageSizes, pageTexts } from './render.ts';

export type ViewerStatus = 'loading' | 'password' | 'ready' | 'error';

export interface LoadOptions {
  readonly src: PdfSource;
  readonly workerSrc: string;
  /** The caller's password handler; without one the viewer shows its own form. */
  readonly onPassword: PasswordHandler | undefined;
  readonly onLoad: ((info: { pages: number; title?: string }) => void) | undefined;
  readonly onError: ((error: Error) => void) | undefined;
}

const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/** A document's state in a `PdfViewer`: loading, its pages and text, and search. */
export class PdfDocumentState {
  status = $state<ViewerStatus>('loading');
  doc = $state.raw<PDFDocumentProxy>();
  sizes = $state.raw<readonly Size[]>([]);
  texts = $state.raw<readonly (readonly string[])[]>();
  outline = $state.raw<readonly OutlineEntry[]>([]);
  metadataTitle = $state<string>();
  /** True while the viewer's own password form is shown after a wrong password. */
  retry = $state(false);
  query = $state('');
  matchIndex = $state(0);

  readonly matches: readonly Match[] = $derived(
    this.texts ? findMatches(this.texts, this.query) : [],
  );
  readonly current: Match | undefined = $derived(this.matches[this.matchIndex]);
  /** True once the text is read and no page has any: a scan, say. */
  readonly noText: boolean = $derived(
    this.texts !== undefined && this.texts.every((items) => items.join('').trim() === ''),
  );

  #answer: ((password: string | undefined) => void) | undefined;

  /** Answers the viewer's own password form. */
  answer(password: string | undefined): void {
    this.#answer?.(password);
    this.#answer = undefined;
    this.status = 'loading';
  }

  #ownPrompt: PasswordHandler = (retry) => {
    this.retry = retry;
    this.status = 'password';
    return new Promise((resolve) => {
      this.#answer = resolve;
    });
  };

  /** Opens `src`; the returned function closes it. */
  load({ src, workerSrc, onPassword, onLoad, onError }: LoadOptions): () => void {
    this.status = 'loading';
    const opened = openDocument({ src, workerSrc, password: onPassword ?? this.#ownPrompt });
    let closed = false;
    void (async () => {
      let doc: PDFDocumentProxy;
      try {
        doc = await opened.promise;
      } catch (error) {
        if (!closed) {
          this.status = 'error';
          if (!(error instanceof PasswordCancelled)) {
            onError?.(asError(error));
          }
        }
        return;
      }
      {
        const [sizes, outline, metadata] = await Promise.all([
          pageSizes(doc),
          readOutline(doc).catch(() => []),
          doc.getMetadata().catch(() => undefined),
        ]);
        if (closed) {
          return;
        }
        const info = metadata?.info;
        this.metadataTitle =
          info && 'Title' in info && typeof info.Title === 'string' && info.Title !== ''
            ? info.Title
            : undefined;
        this.doc = doc;
        this.sizes = sizes;
        this.outline = outline;
        this.status = 'ready';
        onLoad?.({
          pages: doc.numPages,
          ...(this.metadataTitle === undefined ? {} : { title: this.metadataTitle }),
        });
        this.texts = await pageTexts(doc);
      }
    })();
    return () => {
      closed = true;
      opened.destroy();
      this.doc = undefined;
      this.texts = undefined;
      this.sizes = [];
    };
  }

  /** Searches for `query` from its first hit. */
  search(query: string): void {
    this.query = query;
    this.matchIndex = 0;
  }

  /** Moves to the next (`1`) or previous (`-1`) hit, wrapping round. */
  step(direction: 1 | -1): void {
    const total = this.matches.length;
    if (total > 0) {
      this.matchIndex = (this.matchIndex + direction + total) % total;
    }
  }

  /** Reports a page's render failure as the viewer's error. */
  fail(error: Error, onError: ((error: Error) => void) | undefined): void {
    this.status = 'error';
    onError?.(error);
  }
}
