import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PdfSource } from './document.ts';

/** Asks for an encrypted document's password; `retry` is true after a wrong one. Resolve `undefined` to give up. */
export type PasswordHandler = (retry: boolean) => Promise<string | undefined>;

/** Thrown when the password prompt is dismissed. */
export class PasswordCancelled extends Error {
  override readonly name = 'PasswordCancelled';
}

export interface OpenOptions {
  readonly src: PdfSource;
  readonly workerSrc: string;
  readonly password: PasswordHandler;
}

export interface Opened {
  readonly promise: Promise<PDFDocumentProxy>;
  readonly destroy: () => void;
}

const sourceParameters = async (
  src: PdfSource,
): Promise<{ url: string } | { data: Uint8Array }> => {
  if (typeof src === 'string') {
    return { url: src };
  }
  const buffer = src instanceof Blob ? await src.arrayBuffer() : src;
  // A copy: pdf.js transfers the buffer it is given to its worker.
  return { data: new Uint8Array(buffer.slice(0)) };
};

/**
 * Opens a document with pdf.js, loaded on first use so the module costs
 * nothing until a viewer mounts, and never runs on the server.
 */
export function openDocument({ src, workerSrc, password }: OpenOptions): Opened {
  let destroyed = false;
  let destroyTask: (() => void) | undefined;
  const promise = (async () => {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
    const task = pdfjs.getDocument(await sourceParameters(src));
    destroyTask = () => void task.destroy();
    if (destroyed) {
      destroyTask();
    }
    let rejectPassword: ((error: Error) => void) | undefined;
    const cancelled = new Promise<never>((_, reject) => {
      rejectPassword = reject;
    });
    task.onPassword = (update: (value: string) => void, reason: number) => {
      void (async () => {
        const value = await password(reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD);
        if (value === undefined) {
          void task.destroy();
          rejectPassword?.(new PasswordCancelled());
        } else {
          update(value);
        }
      })();
    };
    return Promise.race([task.promise, cancelled]);
  })();
  return {
    promise,
    destroy: () => {
      destroyed = true;
      destroyTask?.();
    },
  };
}
