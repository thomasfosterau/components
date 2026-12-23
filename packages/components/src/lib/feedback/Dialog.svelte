<!-- @component
A modal on the native `<dialog>`, wearing daisyUI’s `modal-box`.
-->
<!--
  Dialog — a modal on the native `<dialog>`, wearing daisyUI's `modal-box`.

  ARIA contract: `showModal()` makes the page behind inert. `NativeDialog`
  adds what the element leaves out: the first focus, Tab kept inside, closing
  that can be refused, no page scroll, and focus back on what opened it.
  `DialogFrame` names and describes it from `title` and `description`.

  `title` is required: a dialog with no accessible name is announced as
  "dialog" and nothing else. `description` is optional but is what turns
  "Delete garden?" into a sentence an assistive-technology user can act on.

  `trigger` receives the props to spread, so an existing `Button` keeps its
  own markup and its own accessible name; `actions` receives `close`, so the
  action row's buttons can dismiss without reaching for the bindable `open`.

  `modal` picks how much of the page the dialog takes over. `true` (the
  default) is the full modal above. `'trap-focus'` keeps focus inside but
  leaves the page scrollable and clickable behind it, with no overlay and no
  `aria-modal`. `false` is a non-modal dialog: focus moves freely, and
  focus leaving it for another element asks to close it (reason
  `'focus-out'`). Escape closes it in every mode. `closeOnOutsidePress`
  turns off closing on a press outside a modal one.

  A dialog opened from inside another is nested: Escape and outside presses reach only the top one. The outer
  panel carries `data-nested-open` and `--bits-dialog-nested-count`, the
  inner `data-nested`, for styling the stack.

  The modal itself is `DialogFrame`, shared with `Drawer`: this file only
  chooses the centred `modal-box`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import DialogFrame from './DialogFrame.svelte';
  import type { CloseRequest } from './dismissal.ts';
  import { dialogSize, modalBox, type DialogSize } from './sizes.ts';

  interface Props {
    /** Whether the dialog is shown. Bindable. */
    open?: boolean | undefined;
    /** Heading — the dialog's accessible name. */
    title: string;
    /** Supporting line under the heading — the accessible description. */
    description?: string | undefined;
    /**
     * Accessible name of the corner close button.
     * @defaultValue `'Close'`
     */
    closeLabel?: string | undefined;
    /**
     * Width step of the `modal-box`.
     * @defaultValue `'md'`
     */
    size?: DialogSize | undefined;
    /** Extra classes on the `modal-box`. */
    class?: string | undefined;
    /** The opening control — the caller's own element, spreading `props`. */
    trigger?: Snippet<[{ props: Record<string, unknown> }]> | undefined;
    /** Buttons for the `modal-action` row. */
    actions?: Snippet<[{ close: () => void }]> | undefined;
    /**
     * The element to focus when the dialog opens (a field, rather than the
     * first button); `undefined` or `null` keeps the default.
     */
    initialFocus?: (() => HTMLElement | null | undefined) | undefined;
    /**
     * The element to focus when the dialog closes, for a dialog opened from
     * code with no trigger; `undefined` or `null` returns focus to the
     * element focused before it opened.
     */
    finalFocus?: (() => HTMLElement | null | undefined) | undefined;
    /**
     * Make it an alert dialog, for a question the reader must answer:
     * `role="alertdialog"`, and a press outside never closes it. Escape and
     * the close button still do.
     * @defaultValue `false`
     */
    alert?: boolean | undefined;
    /**
     * `true`: a full modal. `'trap-focus'`: focus stays inside, but the page
     * behind can still be scrolled and clicked. `false`: non-modal, and
     * focus moving out asks to close it.
     * @defaultValue `true`
     */
    modal?: boolean | 'trap-focus' | undefined;
    /**
     * A press outside a modal dialog asks to close it.
     * @defaultValue `true`
     */
    closeOnOutsidePress?: boolean | undefined;
    /**
     * Asked with the reason before Escape, a press outside, the close
     * button or focus leaving a non-modal dialog closes it; return `false` to keep it open (unsaved changes).
     */
    onCloseRequest?: CloseRequest | undefined;
    /** The dialog body, under the title and description. */
    children: Snippet<[]>;
  }

  let {
    open = $bindable(false),
    title,
    description,
    closeLabel = 'Close',
    size = 'md',
    class: className,
    trigger,
    actions,
    initialFocus,
    finalFocus,
    alert = false,
    modal = true,
    closeOnOutsidePress = true,
    onCloseRequest,
    children,
  }: Props = $props();
</script>

<DialogFrame
  bind:open
  {title}
  {description}
  {closeLabel}
  {trigger}
  {actions}
  {initialFocus}
  {finalFocus}
  {alert}
  {modal}
  {closeOnOutsidePress}
  closeOnFocusOut={modal === false}
  {onCloseRequest}
  {children}
  layout="modal"
  contentClass={[modalBox, dialogSize[size], className]}
/>
