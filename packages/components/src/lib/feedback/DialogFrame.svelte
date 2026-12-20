<!-- @component
The modal body `Dialog` and `Drawer` share; internal, not exported.
-->
<!--
  DialogFrame — one implementation of everything that makes a modal a
  modal, on bits-ui's `Dialog`: the trigger, overlay, focus trap and
  return, Escape, scroll lock, the title and description wiring, the
  labelled close button and the `actions({ close })` row. `Dialog` (a
  centred `modal-box`) and `Drawer` (a panel at an edge) differ only in
  `layout` and the content classes they pass, so the two cannot drift on
  focus, dismissal or labelling.

  `hideTitle` keeps the title as the accessible name but hides it
  visually: a mobile navigation drawer needs a name, not a heading.
-->
<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Dialog } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import IconButtonCore from '../ui/IconButtonCore.svelte';
  import { focusLeft, type CloseReason, type CloseRequest } from './dismissal.ts';

  interface Props {
    open?: boolean | undefined;
    title: string;
    description?: string | undefined;
    closeLabel: string;
    hideTitle?: boolean | undefined;
    /** `modal`: daisyUI `modal-box` flow. `sheet`: a column with a scrolling body and a pinned footer. */
    layout: 'modal' | 'sheet';
    contentClass: ClassValue;
    trigger?: Snippet<[{ props: Record<string, unknown> }]> | undefined;
    actions?: Snippet<[{ close: () => void }]> | undefined;
    /** The element to focus on open, instead of bits-ui's first focusable one. */
    initialFocus?: (() => HTMLElement | null | undefined) | undefined;
    /** The element to focus on close, instead of the one focused before it opened. */
    finalFocus?: (() => HTMLElement | null | undefined) | undefined;
    /** Rendered first inside the panel, above the title row: `BottomSheet`'s grabber. */
    grabber?: Snippet<[]> | undefined;
    /** Extra attributes on the panel (`style`, `data-*`): `BottomSheet`'s live height. */
    contentProps?: Record<string, unknown> | undefined;
    /**
     * Whether the dialog is modal right now. When false the overlay hides,
     * focus is not trapped, the page takes pointer input, a click outside
     * doesn't close it and `aria-modal` is dropped. Escape still closes it.
     * `'trap-focus'` is the same but keeps focus trapped inside.
     */
    modal?: boolean | 'trap-focus' | undefined;
    /**
     * A press outside asks to close it, while modal.
     * @defaultValue `true`
     */
    closeOnOutsidePress?: boolean | undefined;
    /** Focus moving to an element outside asks to close it: a non-modal `Dialog`. */
    closeOnFocusOut?: boolean | undefined;
    /**
     * Set when `modal` can change while open. bits-ui fixes its scroll lock at
     * open, so the frame locks the page's scroll itself, following `modal`;
     * the overlay blocks pointer input.
     */
    modalityChanges?: boolean | undefined;
    /** An alert dialog: `role="alertdialog"`, and a press outside never closes it. */
    alert?: boolean | undefined;
    /** Asked before Escape, a press outside or the close button closes it; `false` refuses. */
    onCloseRequest?: CloseRequest | undefined;
    children: Snippet<[]>;
  }

  let {
    open = $bindable(false),
    title,
    description,
    closeLabel,
    hideTitle = false,
    layout,
    contentClass,
    trigger,
    actions,
    initialFocus,
    finalFocus,
    grabber,
    contentProps,
    modal = true,
    closeOnOutsidePress = true,
    closeOnFocusOut = false,
    modalityChanges = false,
    alert = false,
    onCloseRequest,
    children,
  }: Props = $props();

  /** Hand focus to `initialFocus`'s element when it names one; otherwise bits-ui's default. */
  const onOpenAutoFocus = (event: Event): void => {
    const target = initialFocus?.();
    if (target === null || target === undefined) return;
    event.preventDefault();
    target.focus();
  };

  /** Hand focus to `finalFocus`'s element when it names one; otherwise bits-ui's return. */
  const onCloseAutoFocus = (event: Event): void => {
    const target = finalFocus?.();
    if (target === null || target === undefined) return;
    event.preventDefault();
    target.focus();
  };

  const close = (): void => {
    open = false;
  };
  const sheet = $derived(layout === 'sheet');

  $effect(() => {
    if (!modalityChanges || !open || !blocking) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  });

  /** When `modal` last turned on: bits-ui settles a click outside after a delay, by which time it may have. */
  let modalSince = 0;
  $effect(() => {
    if (blocking) modalSince = performance.now();
  });
  /**
   * Presses that are not a reader dismissing the dialog: one on a toast
   * (toasts stay usable over an open dialog), or one that began while the
   * dialog was not modal.
   */
  const notOutside = (event: PointerEvent): boolean =>
    (event.target instanceof Element && event.target.closest('[data-toaster]') !== null) ||
    event.timeStamp < modalSince;
  /** Those presses never close the dialog; nor does a refused one. */
  const onInteractOutside = (event: PointerEvent): void => {
    if (notOutside(event) || onCloseRequest?.('outside-press') === false) event.preventDefault();
  };

  /** An IME uses Escape to cancel composition, so that Escape isn't a request. */
  const onEscapeKeydown = (event: KeyboardEvent): void => {
    if (event.isComposing || onCloseRequest?.('escape-key') === false) event.preventDefault();
  };

  /** Ask to close; a refusal keeps it open. */
  const requestClose = (reason: CloseReason): void => {
    if (onCloseRequest?.(reason) !== false) open = false;
  };

  /** A non-modal dialog: focus moving to something outside asks to close it. */
  const onfocusout = (event: FocusEvent): void => {
    if (focusLeft(event)) requestClose('focus-out');
  };

  const blocking = $derived(modal === true);

  const closeFromButton = (): void => requestClose('close-button');
</script>

<Dialog.Root bind:open>
  {#if trigger}
    <Dialog.Trigger>
      {#snippet child({ props })}
        {@render trigger({ props })}
      {/snippet}
    </Dialog.Trigger>
  {/if}
  <Dialog.Portal>
    <!-- daisyUI's `modal-backdrop` is a child of an open `.modal`; this is
         the same scrim as an element bits-ui can animate and dismiss from. -->
    <Dialog.Overlay class={['bg-base-300/60 fixed inset-0 z-40', !blocking && 'hidden']} />
    <Dialog.Content
      {...contentProps}
      class={contentClass}
      {onOpenAutoFocus}
      {onCloseAutoFocus}
      trapFocus={modal !== false}
      preventScroll={!modalityChanges && blocking}
      preventBodyPointerEvents={blocking}
      interactOutsideBehavior={blocking && !alert && closeOnOutsidePress ? 'close' : 'ignore'}
      {onInteractOutside}
      {onEscapeKeydown}
      onfocusout={closeOnFocusOut ? onfocusout : undefined}
    >
      <!-- `child`, so `aria-modal` can follow `modal` and `role` can be `alertdialog`: bits-ui always sets both. -->
      {#snippet child({ props: panel })}
        <div {...panel} role={alert ? 'alertdialog' : 'dialog'} aria-modal={blocking ? 'true' : undefined}>
          {@render grabber?.()}
          <div class={['flex items-start justify-between gap-4', sheet && 'px-4 pt-4']}>
            <Dialog.Title class={hideTitle ? 'sr-only' : 'text-lg font-semibold'}>{title}</Dialog.Title>
            <IconButtonCore label={closeLabel} size="sm" class="-mt-1 -mr-1 ms-auto" onclick={closeFromButton}>
              {#snippet icon()}<X class="size-4" />{/snippet}
            </IconButtonCore>
          </div>
          {#if description !== undefined}
            <Dialog.Description class={['text-base-content/70 mt-1 text-sm leading-6', sheet && 'px-4']}>
              {description}
            </Dialog.Description>
          {/if}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <div
            data-dialog-body
            role={sheet ? 'group' : undefined}
            aria-label={sheet ? title : undefined}
            tabindex={sheet ? 0 : undefined}
            class={sheet ? 'min-h-0 flex-1 overflow-y-auto p-4' : 'py-4'}
          >
            {@render children()}
          </div>
          {#if actions}
            <div class={sheet ? 'border-base-300 flex justify-end gap-2 border-t p-4' : 'modal-action'}>
              {@render actions({ close })}
            </div>
          {/if}
        </div>
      {/snippet}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
