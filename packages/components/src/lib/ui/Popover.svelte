<!-- @component
A small floating panel anchored to a trigger, on bits-ui’s `Popover`.
-->
<!--
  Popover — a small floating panel anchored to a trigger, on bits-ui's
  `Popover`.

  Unlike a tooltip, a popover holds INTERACTIVE content: it takes focus, it
  closes on Escape and on an outside click, and it returns focus to the
  trigger. All of that is bits-ui's — it is precisely the hand-rolled part
  that is always subtly wrong.

  ARIA contract: bits-ui gives the trigger `aria-haspopup="dialog"` and
  `aria-expanded` and wires `aria-controls` to the panel, but it leaves the
  panel's own role to the caller — so `role="dialog"` is set here, where the
  focus trap and the Escape handler that make the role true already are. When
  `title` is set the panel is `aria-labelledby` that heading, so it announces
  what it is on open; without a title, label it from the call site. The close button is
  a labelled control, not a bare glyph.

  Both snippets take the caller's own element: `trigger` receives the props
  to spread, so an existing `Button` keeps its own markup.

  `modal` picks how much of the page it holds: `false` lets Tab leave the
  panel, `'trap-focus'` (the default) keeps Tab inside it, and `true` also
  stops the page scrolling. `openOnHover` opens it after `openDelay` on
  pointer hover. A panel opened that way takes no focus and traps none until
  it is pressed or the trigger is clicked; keyboard users open it as usual.
-->
<script lang="ts">
  import { X } from '@lucide/svelte';
  import { Popover } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';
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
    collisionPadding?: number | Partial<Record<'top' | 'right' | 'bottom' | 'left', number>> | undefined;
    /**
     * Keep the panel in view while the trigger scrolls away: `'partial'` until the trigger is gone, `'always'` regardless.
     * @defaultValue `'partial'`
     */
    sticky?: 'partial' | 'always' | undefined;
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
    sticky = 'partial',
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

  const titleId = $props.id();
</script>

<Popover.Root bind:open>
  <Popover.Trigger {openOnHover} {openDelay} {closeDelay}>
    {#snippet child({ props })}
      {@render trigger({ props })}
    {/snippet}
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Content
      {side}
      {align}
      {sideOffset}
      {alignOffset}
      {avoidCollisions}
      {collisionPadding}
      {sticky}
      {hideWhenDetached}
      customAnchor={anchor ?? null}
      trapFocus={modal !== false}
      preventScroll={modal === true}
      role="dialog"
      aria-labelledby={title === undefined ? undefined : titleId}
      class={['card card-border bg-base-100 rounded-box z-50 w-72 p-4 shadow-md', className]}
    >
      {#if closeLabel !== undefined}
        <Popover.Close>
          {#snippet child({ props })}
            <Button {...props} variant="ghost" size="sm" class="absolute top-2 right-2 btn-square">
              <X class="size-4" aria-hidden="true" />
              <VisuallyHidden>{closeLabel}</VisuallyHidden>
            </Button>
          {/snippet}
        </Popover.Close>
      {/if}
      {#if title !== undefined}
        <p id={titleId} class="mb-2 pr-8 font-semibold">{title}</p>
      {/if}
      {@render children()}
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
