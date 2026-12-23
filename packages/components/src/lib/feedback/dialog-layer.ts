/**
 * A `<dialog>` in the browser's top layer: `showModal()` when it is modal,
 * which makes the rest of the page inert, else a `manual` popover.
 *
 * `closedby` could close it on a press outside, but the browser doesn't say
 * which of Escape and a press it was, and `onCloseRequest` promises to. So
 * script answers both, in every browser alike.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';
import { tick } from 'svelte';
import { tabbables } from '../ui/focus-scope.ts';
import { isTopLayer, joinLayers } from '../ui/layer.ts';

/** The open dialogs, the top one last. */
const openDialogs: HTMLDialogElement[] = [];
const listeners = new Set<(top: HTMLDialogElement | undefined) => void>();

const announceTop = (): void => {
  for (const listener of listeners) listener(openDialogs.at(-1));
};

/** Be told which open dialog is on top, now and each time that changes; returns how to stop. */
export function onTopDialog(listener: (top: HTMLDialogElement | undefined) => void): () => void {
  listeners.add(listener);
  listener(openDialogs.at(-1));
  return () => {
    listeners.delete(listener);
  };
}

const isShown = (panel: HTMLDialogElement): boolean => panel.open || panel.matches(':popover-open');

const hide = (panel: HTMLDialogElement): void => {
  if (panel.open) panel.close();
  else if (panel.matches(':popover-open')) panel.hidePopover();
};

/** Show it, or change how it is shown, keeping focus where it was inside it. */
const show = (panel: HTMLDialogElement, modal: boolean): void => {
  const active = document.activeElement;
  const inside = active instanceof HTMLElement && panel.contains(active);
  hide(panel);
  if (modal) panel.showModal();
  else panel.showPopover();
  if (inside) active.focus({ preventScroll: true });
  announceTop();
};

/** A press on `::backdrop` reaches the dialog itself, at a point outside its box. */
const isOutside = (panel: HTMLElement, event: MouseEvent): boolean => {
  if (event.target !== panel) return !event.composedPath().includes(panel);
  const box = panel.getBoundingClientRect();
  return (
    event.clientX < box.left ||
    event.clientX > box.right ||
    event.clientY < box.top ||
    event.clientY > box.bottom
  );
};

export interface DialogLayerOptions {
  /** Whether it is modal, read when it opens. `setModal` changes it later. */
  readonly modal: () => boolean;
  /** The element to focus on open, instead of the first that Tab reaches. */
  readonly initialFocus: () => HTMLElement | null | undefined;
  readonly onEscape: () => void;
  /** A press that began and ended outside it, while it was modal. */
  readonly onPressOutside: () => void;
  /** The browser closed it: a `method="dialog"` form inside. */
  readonly onClosed: () => void;
}

export interface DialogLayer {
  /** Shows the dialog for as long as it is attached. */
  readonly attach: Attachment<HTMLDialogElement>;
  /** Change whether the open dialog is modal. */
  readonly setModal: (modal: boolean) => void;
}

export function dialogLayer(options: DialogLayerOptions): DialogLayer {
  let shown: HTMLDialogElement | undefined;
  let modal = false;

  const attach: Attachment<HTMLDialogElement> = (panel) => {
    const listening = new AbortController();
    const { signal } = listening;

    /** Still attached once `onClosed` has been rendered, it was kept open. */
    const reopen = async (): Promise<void> => {
      await tick();
      if (!signal.aborted) show(panel, modal);
    };
    /** Once what opened it has rendered: a field may be about to get its value. */
    const focusFirst = async (): Promise<void> => {
      await tick();
      if (signal.aborted) return;
      const first =
        options.initialFocus() ??
        panel.querySelector<HTMLElement>('[autofocus]') ??
        tabbables(panel)[0] ??
        panel;
      first.focus({ preventScroll: true });
    };

    joinLayers(panel, options.onEscape, signal);

    /** Whether the press under way began outside: selecting text in it can end there. */
    let began = false;
    const isPressOutside = (event: MouseEvent): boolean =>
      modal && isTopLayer(panel) && isOutside(panel, event);
    document.addEventListener(
      'pointerdown',
      (event) => {
        began = isPressOutside(event);
      },
      { signal, capture: true },
    );
    document.addEventListener(
      'click',
      (event) => {
        if (began && isPressOutside(event)) options.onPressOutside();
        began = false;
      },
      { signal, capture: true },
    );

    // A close request that isn't a key press: Android's back gesture.
    panel.addEventListener(
      'cancel',
      (event) => {
        if (event.target !== panel) return;
        event.preventDefault();
        options.onEscape();
      },
      { signal },
    );
    panel.addEventListener(
      'close',
      (event) => {
        if (event.target !== panel || isShown(panel)) return;
        options.onClosed();
        void reopen();
      },
      { signal },
    );

    shown = panel;
    modal = options.modal();
    openDialogs.push(panel);
    show(panel, modal);
    void focusFirst();

    return () => {
      listening.abort();
      shown = undefined;
      openDialogs.splice(openDialogs.indexOf(panel), 1);
      hide(panel);
      announceTop();
    };
  };

  return {
    attach,
    setModal(next) {
      if (shown === undefined || next === modal) return;
      modal = next;
      show(shown, next);
    },
  };
}
