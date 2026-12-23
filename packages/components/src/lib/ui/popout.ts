/** How a `PopoutWindow` opens: an always-on-top Document Picture-in-Picture window, or a popup. */
export type PopoutMode = 'pip' | 'popup';

/** A popout window's size in CSS pixels. */
export interface PopoutSize {
  readonly width: number;
  readonly height: number;
}

interface DocumentPictureInPicture {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
}

const isDocumentPip = (api: unknown): api is DocumentPictureInPicture =>
  typeof api === 'object' &&
  api !== null &&
  typeof Reflect.get(api, 'requestWindow') === 'function';

/** The opener's Document Picture-in-Picture API, where the browser has one (Chromium 116+). */
const documentPip = (opener: Window): DocumentPictureInPicture | undefined => {
  const api: unknown = Reflect.get(opener, 'documentPictureInPicture');
  return isDocumentPip(api) ? api : undefined;
};

/** Whether `mode` can open here; `'pip'` falls back to a popup elsewhere. */
export const popoutSupported = (opener: Window, mode: PopoutMode): boolean =>
  mode === 'popup' || documentPip(opener) !== undefined;

/**
 * Opens an empty window for a popout: Document Picture-in-Picture when `mode`
 * is `'pip'` and the browser has it, else a popup. Resolves `undefined` when
 * the browser refused (a blocked popup, or no user gesture).
 */
export const openPopoutWindow = async (
  opener: Window,
  mode: PopoutMode,
  size: PopoutSize,
): Promise<Window | undefined> => {
  const pip = mode === 'pip' ? documentPip(opener) : undefined;
  if (pip !== undefined) {
    try {
      return await pip.requestWindow({ width: size.width, height: size.height });
    } catch {
      return undefined;
    }
  }
  const popup = opener.open('', '', `popup,width=${size.width},height=${size.height}`);
  return popup ?? undefined;
};

/** The `<html>` attributes a popout mirrors from its opener. */
const MIRRORED = ['lang', 'dir', 'data-theme', 'class', 'style'] as const;

const mirrorAttributes = (from: Element, to: Element): void => {
  for (const name of MIRRORED) {
    const value = from.getAttribute(name);
    if (value === null) to.removeAttribute(name);
    else to.setAttribute(name, value);
  }
};

/**
 * Makes `target` look like `source`: its stylesheets copied, its `<html>`
 * attributes (`lang`, `dir`, `data-theme`, `class`) mirrored and kept in
 * step, and `title` as its title. Returns a function that stops the sync.
 */
export const preparePopoutDocument = (
  source: Document,
  target: Document,
  title: string,
): (() => void) => {
  target.title = title;
  for (const sheet of source.querySelectorAll('link[rel="stylesheet"], style')) {
    target.head.append(target.importNode(sheet, true));
  }
  mirrorAttributes(source.documentElement, target.documentElement);
  const view = source.defaultView;
  if (view === null) return () => {};
  const observer = new view.MutationObserver(() =>
    mirrorAttributes(source.documentElement, target.documentElement),
  );
  observer.observe(source.documentElement, { attributes: true, attributeFilter: [...MIRRORED] });
  return () => observer.disconnect();
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Focus `win` and the first focusable element in its body, else the body. */
export function focusInto(win: Window): void {
  const { body } = win.document;
  win.focus();
  (body.querySelector<HTMLElement>(FOCUSABLE) ?? body).focus();
}

export interface PopoutAttachment {
  readonly opener: Window;
  readonly win: Window;
  readonly title: string;
  /** Render into the window's body; returns how to take it out again. */
  readonly content: (body: HTMLElement) => () => void;
  /** The window closed by itself: its own close button, or navigation. */
  readonly onClosed: () => void;
}

/**
 * Styles `win` like `opener`, renders `content` in it, and calls `onClosed`
 * when it goes away by itself. Returns a function that takes the content
 * out and closes the window; the opener going away calls it too.
 */
export function attachPopout({
  opener,
  win,
  title,
  content,
  onClosed,
}: PopoutAttachment): () => void {
  const stopSync = preparePopoutDocument(opener.document, win.document, title);
  const remove = content(win.document.body);
  const listening = new AbortController();
  const { signal } = listening;
  const close = (): void => {
    listening.abort();
    stopSync();
    remove();
    if (!win.closed) win.close();
  };
  win.addEventListener('pagehide', onClosed, { signal });
  opener.addEventListener('pagehide', close, { signal });
  return close;
}
