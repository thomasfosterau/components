<!-- @component
Supplementary text on hover and on keyboard focus.
-->
<!--
  Tooltip — works alone, `<Tooltip text="…">{trigger}</Tooltip>` is the whole
  API; inside a `TooltipProvider` (and so inside every `Toolbar`) neighbours
  open without the delay once one has shown. One shows at a time.

  The bubble is `popover="hint"`, which leaves an open `Popover` alone, so a
  tooltip works inside one. Browsers without `hint` treat it as `manual`, and
  `layer` does the rest. Activating the trigger, Escape and a press outside
  close it.

  ARIA contract: `aria-describedby` from the trigger to the bubble while it
  is open — DESCRIBED, not labelled, because a tooltip supplements a name it
  must never be the only source of. An icon-only control still needs its own
  accessible name (`VisuallyHidden`, or `aria-label`); a tooltip is not it,
  since a tooltip is unreachable to touch users entirely. A caller who
  repeats the name in the text should shorten the text rather than hide it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import { hoverIntent } from './hover-intent.ts';
  import Overlay from './Overlay.svelte';
  import { createTooltipGroup, getTooltipGroup } from './tooltip-context.ts';

  interface Props {
    /** The tooltip's text. Ignored when `content` is given. */
    text?: string | undefined;
    /** Richer tooltip content, in place of `text`. */
    content?: Snippet<[]> | undefined;
    /**
     * Preferred side of the trigger; flipped on collision.
     * @defaultValue `'top'`
     */
    side?: 'top' | 'right' | 'bottom' | 'left' | undefined;
    /**
     * Distance in pixels from the trigger.
     * @defaultValue `6`
     */
    sideOffset?: number | undefined;
    /** Milliseconds of hover before it opens: 400 alone, else its `TooltipProvider`'s. */
    openDelay?: number | undefined;
    /** Whether the tooltip is open. Bindable. */
    open?: boolean | undefined;
    /** Extra classes on the content bubble. */
    class?: string | undefined;
    /** The trigger — the caller's own element, spreading `props` onto it. */
    children: Snippet<[{ props: Record<string, unknown> }]>;
  }

  let {
    text,
    content,
    side = 'top',
    sideOffset = 6,
    openDelay,
    open = $bindable(false),
    class: className,
    children,
  }: Props = $props();

  const id = $props.id();
  const group =
    getTooltipGroup() ??
    createTooltipGroup(
      () => 400,
      () => 300,
    );

  let element: HTMLElement | null = null;
  /** Focus opened it, so the pointer leaving doesn't close it. */
  let focused = $state(false);
  /** A press is under way or a touch came last: the focus it gives doesn't open the tooltip. */
  let pressed = false;

  const hover = hoverIntent({
    trigger: () => element,
    openDelay: () => group.openDelay(openDelay),
    closeDelay: () => 0,
    onOpen: () => {
      open = true;
    },
    onClose: () => close(),
  });

  const close = (): void => {
    hover.cancel();
    open = false;
    focused = false;
  };

  const triggerProps = $derived({
    tabindex: 0,
    'aria-describedby': open ? id : undefined,
    'data-state': open ? 'open' : 'closed',
    'data-tooltip-trigger': '',
    onpointerenter: hover.onpointerenter,
    onpointerleave: hover.onpointerleave,
    onpointerdown: (event: PointerEvent) => {
      close();
      pressed = true;
      if (event.pointerType === 'touch') return;
      const page =
        event.currentTarget instanceof Element ? event.currentTarget.ownerDocument : document;
      page.addEventListener(
        'pointerup',
        () => {
          pressed = false;
        },
        { once: true },
      );
    },
    onfocus: () => {
      if (pressed) return;
      hover.cancel();
      focused = true;
      open = true;
    },
    onblur: () => {
      pressed = false;
      close();
    },
    onclick: close,
    [createAttachmentKey()]: (node: HTMLElement) => {
      element = node;
      return () => {
        if (element === node) element = null;
      };
    },
  });

  /** The page scrolled the trigger from under the pointer. */
  const onscroll = ({ target }: Event): void => {
    if (!focused && target instanceof Node && target.contains(element)) close();
  };
  const showing = (): (() => void) => {
    group.opened();
    addEventListener('scroll', onscroll, { capture: true, passive: true });
    return () => {
      removeEventListener('scroll', onscroll, { capture: true });
      group.closed();
    };
  };
</script>

{@render children({ props: triggerProps })}
<Overlay
  {id}
  {open}
  kind="hint"
  trigger={() => element}
  onDismiss={close}
  place={{ side, align: 'center', offset: sideOffset, hideWhenDetached: false }}
  role="tooltip"
  data-tooltip-content=""
  class={[
    'bg-neutral text-neutral-content rounded-box z-50 max-w-xs px-3 py-1.5 text-sm shadow-md forced-colors:border',
    className,
  ]}
  {@attach showing}
  {@attach !focused && hover.follow}
>
  {#if content}
    {@render content()}
  {:else if text !== undefined}
    {text}
  {/if}
</Overlay>
