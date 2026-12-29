<!-- @component
A modal panel that slides in from an edge: a filters sheet, a mobile action sheet, mobile navigation.
-->
<!--
  Drawer — `Dialog`'s contract at an edge of the screen. It shares
  `DialogFrame` with `Dialog`, so the `role="dialog"` with `aria-modal`, the focus
  trap and return, Escape and overlay dismissal, scroll lock, the title as the
  accessible name (kept as the name when `hideTitle` hides it) and the
  labelled close button are one implementation.

  Not daisyUI's `drawer`: that is driven by a hidden checkbox and a
  `<label>` overlay, which gives no focus trap, no focus move or return, no
  Escape, no `aria-modal` and no name, and leaves the page behind it in the
  Tab order. Only daisyUI's look is borrowed here.

  The panel is a column: the title row, a body that scrolls on its own, and
  an `actions({ close })` footer that stays put. `start` / `end` follow
  the writing direction, so a `start` drawer opens from the right in RTL.
  It does not animate, so there is no motion to reduce.

  A finger can swipe it back toward its edge: the panel follows the touch,
  and released past half its depth, or flicked, it asks to close with reason
  `'swipe'`. A `top` / `bottom` drawer swipes from its title row and footer,
  since its body scrolls on the same axis. Touches on form controls or
  `[data-swipe-ignore]` never swipe. Mouse and pen don't drag; the close
  button, Escape and the overlay remain, so no close needs a gesture.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import DialogFrame from './DialogFrame.svelte';
  import type { CloseRequest } from './dismissal.ts';
  import { drawerSwipe } from './drawer-swipe.ts';
  import {
    drawerHeight,
    drawerSide,
    drawerWidth,
    type DrawerSide,
    type DrawerSize,
  } from './sizes.ts';

  interface Props {
    /** Whether the drawer is shown. Bindable. */
    open?: boolean | undefined;
    /** Heading — the panel's accessible name. */
    title: string;
    /** Supporting line under the heading — the accessible description. */
    description?: string | undefined;
    /**
     * The edge the panel enters from.
     * @defaultValue `'end'`
     */
    side?: DrawerSide | undefined;
    /**
     * Width at `start` / `end`, height at `top` / `bottom`.
     * @defaultValue `'md'`
     */
    size?: DrawerSize | undefined;
    /**
     * Accessible name of the corner close button.
     * @defaultValue `'Close'`
     */
    closeLabel?: string | undefined;
    /** Hide the title visually; it stays the accessible name (mobile navigation). */
    hideTitle?: boolean | undefined;
    /** Extra classes on the panel. */
    class?: string | undefined;
    /** The opening control — the caller's own element, spreading `props`. */
    trigger?: Snippet<[{ props: Record<string, unknown> }]> | undefined;
    /** A footer row that stays in view; receives `close`. */
    actions?: Snippet<[{ close: () => void }]> | undefined;
    /**
     * A finger can swipe the panel back toward its edge to close it.
     * @defaultValue `true`
     */
    swipeable?: boolean | undefined;
    /**
     * Asked with the reason before Escape, a press outside, the close
     * button or a swipe closes it; return `false` to keep it open (unsaved changes).
     */
    onCloseRequest?: CloseRequest | undefined;
    /** The panel body; it scrolls when long. */
    children: Snippet<[]>;
  }

  let {
    open = $bindable(false),
    title,
    description,
    side = 'end',
    size = 'md',
    closeLabel = 'Close',
    hideTitle = false,
    class: className,
    trigger,
    actions,
    swipeable = true,
    onCloseRequest,
    children,
  }: Props = $props();

  const horizontal = $derived(side === 'start' || side === 'end');

  const swipe = drawerSwipe({
    side: () => side,
    enabled: () => swipeable,
    onSwipe: () => {
      if (onCloseRequest?.('swipe') !== false) open = false;
    },
  });
  const contentProps = { [createAttachmentKey()]: swipe };

  /**
   * Which default touch gestures the panel leaves to the browser: a side
   * drawer keeps vertical scrolling and takes horizontal moves; a top or
   * bottom one takes every move outside its scrolling body.
   */
  const touchAction: Record<DrawerSide, string> = {
    start: 'touch-pan-y',
    end: 'touch-pan-y',
    top: '[&>:not([data-dialog-body])]:touch-none',
    bottom: '[&>:not([data-dialog-body])]:touch-none',
  };
</script>

<DialogFrame
  bind:open
  {title}
  {description}
  {closeLabel}
  {hideTitle}
  {trigger}
  {actions}
  {onCloseRequest}
  {children}
  layout="sheet"
  {contentProps}
  contentClass={[
    'bg-base-100 fixed z-50 flex flex-col overflow-visible shadow-xl outline-hidden forced-colors:border',
    drawerSide[side],
    horizontal ? drawerWidth[size] : drawerHeight[size],
    swipeable && touchAction[side],
    className,
  ]}
/>
