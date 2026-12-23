import type { Attachment } from 'svelte/attachments';
import { onTopDialog } from './dialog-layer.ts';

/** Move `element` to the end of `parent`, keeping focus inside it. */
const moveTo = (parent: Element, element: HTMLElement): void => {
  const active = document.activeElement;
  parent.append(element);
  if (active instanceof HTMLElement && element.contains(active)) active.focus();
};

/**
 * Keep the element usable over an open dialog. A modal one makes everything
 * outside it inert, so the element moves into it, as a popover of its own so
 * that the dialog's box neither clips nor places it, and back when it closes.
 */
export const overDialogs: Attachment<HTMLElement> = (element) => {
  const home = element.parentElement;
  if (home === null) return;
  return onTopDialog((top) => {
    element.removeAttribute('popover');
    if (element.parentElement !== (top ?? home)) moveTo(top ?? home, element);
    if (top === undefined) return;
    element.popover = 'manual';
    element.showPopover();
  });
};
