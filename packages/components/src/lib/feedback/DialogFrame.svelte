<!-- @component
The modal body `Dialog` and `Drawer` share; internal, not exported.
-->
<!--
  DialogFrame — what goes in the panel: the title and description wiring,
  the labelled close button, the body and the `actions({ close })` row, and
  the reasons a close is asked for. `NativeDialog` is the panel itself.
  `Dialog` (a centred `modal-box`) and `Drawer` (a panel at an edge) differ
  only in `layout` and the content classes they pass, so the two cannot drift
  on focus, dismissal or labelling.

  `hideTitle` keeps the title as the accessible name but hides it
  visually: a mobile navigation drawer needs a name, not a heading.
-->
<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import type { ClassValue } from 'svelte/elements';
  import IconButtonCore from '../ui/IconButtonCore.svelte';
  import { focusLeft, type CloseReason, type CloseRequest } from './dismissal.ts';
  import NativeDialog from './NativeDialog.svelte';

  interface Props {
    open?: boolean | undefined;
    title: string;
    description?: string | undefined;
    /** Names the close button; without it there is none. */
    closeLabel?: string | undefined;
    hideTitle?: boolean | undefined;
    /** `modal`: daisyUI `modal-box` flow. `sheet`: a column with a scrolling body and a pinned footer. */
    layout: 'modal' | 'sheet';
    contentClass: ClassValue;
    trigger?: Snippet<[{ props: Record<string, unknown> }]> | undefined;
    actions?: Snippet<[{ close: () => void }]> | undefined;
    /** The element to focus on open, instead of the first that Tab reaches. */
    initialFocus?: (() => HTMLElement | null | undefined) | undefined;
    /** The element to focus on close, instead of the one focused before it opened. */
    finalFocus?: (() => HTMLElement | null | undefined) | undefined;
    /** Rendered first inside the panel, above the title row: `BottomSheet`'s grabber. */
    grabber?: Snippet<[]> | undefined;
    /** Extra attributes on the panel (`style`, `data-*`): `BottomSheet`'s live height. */
    contentProps?: Record<string, unknown> | undefined;
    /**
     * Whether the dialog is modal right now. When false there is no overlay,
     * focus is not trapped, the page takes pointer input, a click outside
     * doesn't close it and `aria-modal` is dropped. Escape still closes it.
     * `'trap-focus'` is the same but keeps focus trapped inside. It can
     * change while the dialog is open.
     */
    modal?: boolean | 'trap-focus' | undefined;
    /**
     * A press outside asks to close it, while modal.
     * @defaultValue `true`
     */
    closeOnOutsidePress?: boolean | undefined;
    /** Focus moving to an element outside asks to close it: a non-modal `Dialog`. */
    closeOnFocusOut?: boolean | undefined;
    /** An alert dialog: `role="alertdialog"`, and a press outside never closes it. */
    alert?: boolean | undefined;
    /** Asked before Escape, a press outside or the close button closes it; `false` refuses. */
    onCloseRequest?: CloseRequest | undefined;
    children?: Snippet<[]> | undefined;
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
    alert = false,
    onCloseRequest,
    children,
  }: Props = $props();

  const uid = $props.id();
  const panelId = `${uid}-panel`;
  const titleId = `${uid}-title`;
  const descriptionId = `${uid}-description`;

  /** The classes of each part; `-mx-1` leaves room for a focus ring, which scrolling would clip. */
  const parts = {
    modal: {
      header: '',
      description: '',
      body: '-mx-1 min-h-0 overflow-y-auto overscroll-contain px-1 py-4',
      actions: 'modal-action',
    },
    sheet: {
      header: 'px-4 pt-4',
      description: 'px-4',
      body: 'min-h-0 flex-1 overflow-y-auto p-4',
      actions: 'border-base-300 flex justify-end gap-2 border-t p-4',
    },
  };
  const part = $derived(parts[layout]);
  /** A sheet's body is a Tab stop, to scroll by keyboard. */
  const bodyProps = $derived(
    layout === 'sheet' ? { role: 'group', 'aria-label': title, tabindex: 0 } : {},
  );
  const blocking = $derived(modal === true);

  const close = (): void => {
    open = false;
  };
  /** Ask to close; a refusal keeps it open. */
  const requestClose = (reason: CloseReason): void => {
    if (onCloseRequest?.(reason) !== false) open = false;
  };
  const closeFromButton = (): void => requestClose('close-button');
  const onPressOutside = (): void => {
    if (closeOnOutsidePress && !alert) requestClose('outside-press');
  };
  /** A non-modal dialog: focus moving to something outside asks to close it. */
  const onfocusout = (event: FocusEvent): void => {
    if (open && focusLeft(event)) requestClose('focus-out');
  };

  let button: HTMLElement | null = null;
  const triggerProps = $derived({
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    'aria-controls': open ? panelId : undefined,
    'data-state': open ? 'open' : 'closed',
    onclick: () => {
      open = true;
    },
    [createAttachmentKey()]: (element: HTMLElement) => {
      button = element;
      return () => {
        if (button === element) button = null;
      };
    },
  });
</script>

{@render trigger?.({ props: triggerProps })}
<NativeDialog
  {...contentProps}
  id={panelId}
  {open}
  {modal}
  trigger={() => button}
  {initialFocus}
  {finalFocus}
  onEscape={() => requestClose('escape-key')}
  {onPressOutside}
  onClosed={close}
  role={alert ? 'alertdialog' : undefined}
  aria-labelledby={titleId}
  aria-describedby={description === undefined ? undefined : descriptionId}
  class={['text-base-content', blocking && 'backdrop:bg-base-300/60', contentClass]}
  onfocusout={closeOnFocusOut ? onfocusout : undefined}
>
  {@render grabber?.()}
  <div class={['flex shrink-0 items-start justify-between gap-4', part.header]}>
    <h2 id={titleId} class={hideTitle ? 'sr-only' : 'text-lg font-semibold'}>{title}</h2>
    {#if closeLabel !== undefined}
      <IconButtonCore
        label={closeLabel}
        size="sm"
        class="ms-auto -mt-1 -mr-1"
        onclick={closeFromButton}
      >
        {#snippet icon()}<X class="size-4" />{/snippet}
      </IconButtonCore>
    {/if}
  </div>
  {#if description !== undefined}
    <p
      id={descriptionId}
      class={['text-base-content/70 mt-1 shrink-0 text-sm leading-6', part.description]}
    >
      {description}
    </p>
  {/if}
  {#if children}
    <div data-dialog-body {...bodyProps} class={part.body}>
      {@render children()}
    </div>
  {/if}
  {#if actions}
    <div class={['shrink-0', part.actions]}>
      {@render actions({ close })}
    </div>
  {/if}
</NativeDialog>
