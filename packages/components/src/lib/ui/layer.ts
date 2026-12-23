/**
 * What a popup in the top layer needs beyond the `popover` attribute: a place
 * in the document inside the dialog or panel it was opened from, and one
 * order in which open layers answer Escape and a press outside.
 *
 * bits-ui keeps that order in two maps on `globalThis`, and each of its layers
 * acts only while it is the last entry. Joining the same maps is what lets a
 * bits-ui `Select` open inside one of these, and one of these inside a bits-ui
 * dialog of an app's own, without both closing on one key.
 *
 * @module
 */

import type { Attachment } from 'svelte/attachments';

/**
 * How the browser treats the popup. `auto` closes on Escape, on a press
 * outside and when another opens; `hint` is the same for a tooltip and leaves
 * an open `auto` popover alone; `manual` closes only when told to. A browser
 * without `hint` treats it as `manual`.
 */
export type LayerKind = 'auto' | 'hint' | 'manual';

interface Layer {
  readonly kind: LayerKind;
  readonly panel: HTMLElement;
  readonly dismiss: () => void;
}

type LayerMap = Map<object, { readonly current: string }>;

declare global {
  // `var` is what declares a property of `globalThis`.
  var bitsEscapeLayers: LayerMap | undefined;
  var bitsDismissableLayers: LayerMap | undefined;
}

/** Both of bits-ui's layer maps, made if bits-ui hasn't loaded. */
function layerMaps(): readonly [escape: LayerMap, press: LayerMap] {
  globalThis.bitsEscapeLayers ??= new Map();
  globalThis.bitsDismissableLayers ??= new Map();
  return [globalThis.bitsEscapeLayers, globalThis.bitsDismissableLayers];
}

/** The layer that answers: the last that doesn't defer. */
const topmost = (map: LayerMap): object | undefined =>
  [...map].findLast(([, { current }]) => current === 'close' || current === 'ignore')?.[0];

/** This module's layers, by panel. */
const panels = new WeakMap<Element, Layer>();
const hints = new WeakSet<object>();

/** Whether `panel` is the top layer, not counting any tooltip over it. */
export function isTopLayer(panel: Element): boolean {
  const [, press] = layerMaps();
  const solid: LayerMap = new Map([...press].filter(([layer]) => !hints.has(layer)));
  return topmost(solid) === panels.get(panel);
}

/** Add a layer on top of the open ones: Escape calls `onEscape` while it is the top one, until `signal` aborts. */
function join(self: Layer, onEscape: () => void, signal: AbortSignal): void {
  const maps = layerMaps();
  const [escapes] = maps;
  panels.set(self.panel, self);
  for (const map of maps) map.set(self, { current: 'close' });

  // Before the browser's own handling, which would close a layer that isn't on top.
  // The panel's own document, which is another window's in a `PopoutWindow`.
  self.panel.ownerDocument.addEventListener(
    'keydown',
    (event) => {
      // An IME uses Escape to cancel composition.
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
      if (topmost(escapes) !== self) return;
      event.preventDefault();
      onEscape();
    },
    { signal },
  );
  signal.addEventListener('abort', () => {
    for (const map of maps) map.delete(self);
  });
}

/** `join` for a panel that shows and hides itself. */
export const joinLayers = (panel: HTMLElement, onEscape: () => void, signal: AbortSignal): void =>
  join({ kind: 'manual', panel, dismiss: onEscape }, onEscape, signal);

let openHint: Layer | undefined;

/** What a popup is opened from is what it closes with, and what keeps it out of an `inert` page. */
const HOST = 'dialog, [popover], [role="dialog"], [role="alertdialog"]';

/** Where a popup opened from `trigger` is rendered: the dialog or panel around it, else its document's `<body>`. */
export const layerHost = (trigger: Element | null | undefined): Element =>
  trigger?.closest(HOST) ?? trigger?.ownerDocument.body ?? document.body;

/** Move the element to its `layerHost`, going by `trigger` or else by where it was rendered, and take it out again with the component. */
export const portal =
  (trigger?: () => Element | null | undefined): Attachment<HTMLElement> =>
  (panel) => {
    layerHost(trigger === undefined ? panel.parentElement : trigger()).append(panel);
    return () => panel.remove();
  };

export interface LayerOptions {
  readonly kind: LayerKind;
  /** The element that opens it: a press there is its own business, not one outside. */
  readonly trigger: () => Element | null | undefined;
  /** Close it: Escape, a press outside, or the browser closed it. Still attached afterwards, it opens again. */
  readonly onDismiss: () => void;
  /** Instead of `onDismiss` for Escape. */
  readonly onEscape?: (() => void) | undefined;
}

/** Show the element in the top layer for as long as it is attached. */
export const layer =
  ({ kind, trigger, onDismiss, onEscape = onDismiss }: LayerOptions): Attachment<HTMLElement> =>
  (panel) => {
    const [, presses] = layerMaps();
    const self: Layer = { kind, panel, dismiss: onDismiss };
    const listening = new AbortController();
    const { signal } = listening;

    if (kind === 'hint') {
      if (openHint !== undefined && !openHint.panel.contains(panel)) openHint.dismiss();
      openHint = self;
      hints.add(self);
    }
    join(self, onEscape, signal);

    const pressOutside = (event: MouseEvent): void => {
      if (topmost(presses) !== self) return;
      const path = event.composedPath();
      const from = trigger();
      if (path.includes(panel) || (from !== null && from !== undefined && path.includes(from))) {
        return;
      }
      onDismiss();
    };
    if (kind !== 'auto') {
      // A finger that scrolls the page also starts with a press; a tap ends in a click.
      panel.ownerDocument.addEventListener(
        'pointerdown',
        (event) => {
          if (event.pointerType !== 'touch') pressOutside(event);
        },
        { signal, capture: true },
      );
      panel.ownerDocument.addEventListener(
        'click',
        (event) => {
          if (event instanceof PointerEvent && event.pointerType === 'touch') pressOutside(event);
        },
        { signal, capture: true },
      );
    }

    panel.addEventListener(
      'beforetoggle',
      (event) => {
        if (event.target === panel && event.newState === 'closed') onDismiss();
      },
      { signal },
    );
    panel.addEventListener(
      'toggle',
      (event) => {
        if (event.target === panel && !panel.matches(':popover-open')) panel.showPopover();
      },
      { signal },
    );
    panel.showPopover();

    return () => {
      listening.abort();
      if (openHint === self) openHint = undefined;
      if (panel.isConnected && panel.matches(':popover-open')) panel.hidePopover();
    };
  };
