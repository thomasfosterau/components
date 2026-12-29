<!-- @component
A small floating panel anchored to a trigger, for interactive content.
-->
<!--
  Popover — unlike a tooltip it holds INTERACTIVE content: it takes focus,
  closes on Escape and on an outside press, and returns focus to the trigger.
  The panel is a native `popover="auto"` in the top layer, so opening another
  one that isn't inside it closes it, as the platform does.

  ARIA contract: the trigger has `aria-haspopup="dialog"`, `aria-expanded`
  and, while open, `aria-controls`; the panel is `role="dialog"`. When
  `title` is set the panel is `aria-labelledby` that heading, so it announces
  what it is on open; without a title, label it from the call site. The close
  button is a labelled control, not a bare glyph.

  `trigger` receives the props to spread, so an existing `Button` keeps its
  own markup; it must be something a click activates, a button or a link.

  A panel `openOnHover` opened takes no focus and traps none until it is
  pressed or the trigger is clicked, and is a `manual` popover, which that
  click doesn't close first; keyboard users open it as usual.

  `BitsConfig` sends the bits-ui popups inside the panel (a `Select`, a date
  picker) into it: in `<body>` they would open under the top layer.
-->
<script lang="ts">
  import { X } from '@lucide/svelte';
  import { BitsConfig } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import Button from './Button.svelte';
  import { focusScope, lockScroll } from './focus-scope.ts';
  import { hoverIntent } from './hover-intent.ts';
  import Overlay from './Overlay.svelte';
  import VisuallyHidden from './VisuallyHidden.svelte';

  interface Props {
    /** Whether the panel is open. Bindable. */
    open?: boolean | undefined;
    /**
     * Which side of the trigger the panel opens on.
     * @defaultValue `'bottom'`
     */
    side?: 'top' | 'right' | 'bottom' | 'left' | undefined;
    /**
     * Alignment against the trigger along that side.
     * @defaultValue `'center'`
     */
    align?: 'start' | 'center' | 'end' | undefined;
    /**
     * Distance in pixels from the trigger.
     * @defaultValue `8`
     */
    sideOffset?: number | undefined;
    /**
     * Offset in pixels along the trigger, from the `align` edge.
     * @defaultValue `0`
     */
    alignOffset?: number | undefined;
    /**
     * Flip and shift the panel to keep it within the viewport.
     * @defaultValue `true`
     */
    avoidCollisions?: boolean | undefined;
    /**
     * Space in pixels kept between the panel and the viewport edges.
     * @defaultValue `8`
     */
    collisionPadding?:
      | number
      | Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>
      | undefined;
    /**
     * Hide the panel when the trigger is scrolled out of view.
     * @defaultValue `false`
     */
    hideWhenDetached?: boolean | undefined;
    /** Anchor the panel to this element (or selector) instead of the trigger. */
    anchor?: HTMLElement | string | undefined;
    /**
     * `false`: Tab can leave the panel. `'trap-focus'`: Tab stays inside it. `true`: Tab stays inside and the page doesn't scroll.
     * @defaultValue `'trap-focus'`
     */
    modal?: boolean | 'trap-focus' | undefined;
    /**
     * Open on pointer hover as well as on press. A hover-opened panel takes no focus.
     * @defaultValue `false`
     */
    openOnHover?: boolean | undefined;
    /**
     * Milliseconds of hover before it opens, with `openOnHover`.
     * @defaultValue `700`
     */
    openDelay?: number | undefined;
    /**
     * Milliseconds after the pointer leaves before a hover-opened panel closes.
     * @defaultValue `300`
     */
    closeDelay?: number | undefined;
    /** Heading for the panel; becomes its accessible name. */
    title?: string | undefined;
    /**
     * Accessible name of the close button. Omit to hide the button.
     * @defaultValue `'Close'`
     */
    closeLabel?: string | undefined;
    /** Extra classes on the panel. */
    class?: string | undefined;
    /** The trigger — the caller's own element, spreading `props` onto it. */
    trigger: Snippet<[{ props: Record<string, unknown> }]>;
    /** The panel body, under `title` when one is given. */
    children: Snippet<[]>;
  }

  let {
    open = $bindable(false),
    side = 'bottom',
    align = 'center',
    sideOffset = 8,
    alignOffset = 0,
    avoidCollisions = true,
    collisionPadding = 8,
    hideWhenDetached = false,
    anchor,
    modal = 'trap-focus',
    openOnHover = false,
    openDelay = 700,
    closeDelay = 300,
    title,
    closeLabel = 'Close',
    class: className,
    trigger,
    children,
  }: Props = $props();

  const uid = $props.id();
  const titleId = `${uid}-title`;
  const panelId = `${uid}-panel`;

  let button: HTMLElement | null = null;
  /** The pointer resting on the trigger opened it, rather than a press. */
  let hovered = $state(false);
  /** Whether a hover-opened panel has been pressed, or focused, and so stays. */
  let kept = $state(false);

  const setOpen = (next: boolean): void => {
    open = next;
    if (next) return;
    hovered = false;
    kept = false;
  };
  const close = (): void => setOpen(false);

  const hover = hoverIntent({
    trigger: () => button,
    openDelay: () => openDelay,
    closeDelay: () => closeDelay,
    onOpen: () => {
      if (open) return;
      hovered = true;
      open = true;
    },
    onClose: () => {
      if (hovered && !kept) close();
    },
  });

  const keep = (): void => {
    kept = true;
    hover.cancel();
  };

  /** Whether it was open when the press began: the browser closes it before the click arrives. */
  let openAtPress = false;
  const onpointerdown = (): void => {
    openAtPress = open;
  };
  const onclick = (event: MouseEvent): void => {
    hover.cancel();
    if (hovered && !kept) {
      keep();
      return;
    }
    // A click from the keyboard, or from script, had no press.
    setOpen(!(event.detail === 0 ? open : openAtPress));
  };

  const triggerProps = $derived({
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    'aria-controls': open ? panelId : undefined,
    'data-state': open ? 'open' : 'closed',
    'data-popover-trigger': '',
    onpointerdown,
    onclick,
    onpointerenter: openOnHover ? hover.onpointerenter : undefined,
    onpointerleave: openOnHover ? hover.onpointerleave : undefined,
    [createAttachmentKey()]: (element: HTMLElement) => {
      button = element;
      return () => {
        if (button === element) button = null;
      };
    },
  });

  /** Kept after it closes, so a popup closing inside it isn't sent to `<body>` first. */
  let panel: HTMLElement | undefined = $state.raw();
  const remember = (element: HTMLElement): void => {
    panel = element;
  };

  const anchorElement = (): Element | null =>
    typeof anchor === 'string' ? document.querySelector(anchor) : (anchor ?? button);
  const takesFocus = (): boolean => !hovered || kept;
  const scope = focusScope({
    trigger: () => button,
    entersOnOpen: takesFocus,
    traps: () => modal !== false && takesFocus(),
    onOvertaken: close,
  });
</script>

{@render trigger({ props: triggerProps })}
<Overlay
  {open}
  kind={hovered ? 'manual' : 'auto'}
  trigger={() => button}
  onDismiss={close}
  place={{
    anchor: anchorElement,
    side,
    align,
    offset: sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
    hideWhenDetached,
  }}
  id={panelId}
  role="dialog"
  tabindex={-1}
  aria-labelledby={title === undefined ? undefined : titleId}
  data-popover-content=""
  class={[
    'card card-border bg-base-100 rounded-box z-50 w-72 p-4 shadow-md outline-hidden',
    className,
  ]}
  onpointerdown={keep}
  onfocusin={keep}
  {@attach remember}
  {@attach scope}
  {@attach modal === true && lockScroll}
  {@attach hovered && hover.follow}
>
  {#if closeLabel !== undefined}
    <Button variant="ghost" size="sm" class="btn-square absolute end-2 top-2" onclick={close}>
      <X class="size-4" aria-hidden="true" />
      <VisuallyHidden>{closeLabel}</VisuallyHidden>
    </Button>
  {/if}
  {#if title !== undefined}
    <p id={titleId} class="mb-2 pe-8 font-semibold">{title}</p>
  {/if}
  <BitsConfig {...panel === undefined ? {} : { defaultPortalTo: panel }}>
    {@render children()}
  </BitsConfig>
</Overlay>
