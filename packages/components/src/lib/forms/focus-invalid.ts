import { tick } from 'svelte';

const tabbable =
  'input:not([type="hidden"]), select, textarea, button, a[href], [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

const isDisabled = (element: Element): boolean =>
  element.matches(':disabled') || element.closest('[aria-disabled="true"]') !== null;

const isTextual = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
  element instanceof HTMLTextAreaElement ||
  (element instanceof HTMLInputElement &&
    ['text', 'search', 'email', 'url', 'tel', 'password', 'number', ''].includes(element.type));

/** A native radio hands focus to its group's checked radio, as the arrow keys would. */
const radioTarget = (radio: HTMLInputElement): HTMLInputElement => {
  const group = radio.form?.elements.namedItem(radio.name);
  if (group instanceof RadioNodeList) {
    for (const member of group) {
      if (member instanceof HTMLInputElement && member.checked && !isDisabled(member))
        return member;
    }
  }
  return radio;
};

/** Where focus goes for one invalid element, or `undefined` when nothing in it can take focus. */
const focusTarget = (element: Element): HTMLElement | undefined => {
  if (!(element instanceof HTMLElement) || isDisabled(element)) return undefined;
  if (element instanceof HTMLInputElement && element.type === 'radio') return radioTarget(element);
  if (element.matches(tabbable)) return element;
  const inner = [...element.querySelectorAll(tabbable)].find(
    (child): child is HTMLElement => child instanceof HTMLElement && !isDisabled(child),
  );
  if (inner instanceof HTMLInputElement && inner.type === 'radio') return radioTarget(inner);
  return inner;
};

const byDocumentOrder = (a: Element, b: Element): number =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * Focus the first element marked `aria-invalid="true"` in `form`, in document
 * order, counting controls outside it that join it with `form=`. A group that
 * can't take focus passes it to its first enabled control, a radio to its
 * group's checked radio, and a text field's contents are selected. Disabled
 * controls are skipped. Returns whether anything was focused.
 */
export const focusFirstInvalid = (form: HTMLFormElement): boolean => {
  const invalid = new Set<Element>(form.querySelectorAll('[aria-invalid="true"]'));
  for (const control of form.elements) {
    if (control.getAttribute('aria-invalid') === 'true') invalid.add(control);
  }
  for (const element of [...invalid].toSorted(byDocumentOrder)) {
    const target = focusTarget(element);
    if (target !== undefined) {
      target.focus();
      if (isTextual(target)) target.select();
      return true;
    }
  }
  return false;
};

/** Resolves once the DOM has settled after a submit: Svelte's update, then the next frame. */
export const afterRender = async (): Promise<void> => {
  await tick();
  await new Promise((resolve) => requestAnimationFrame(resolve));
};
