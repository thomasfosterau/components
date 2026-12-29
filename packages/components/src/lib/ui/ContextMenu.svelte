<!-- @component
A menu that opens at the pointer on a right-click (or long-press) of a region, on bits-ui's `ContextMenu`.
-->
<!--
  ContextMenu — the actions for one thing (a row in a list, a node on a
  canvas, an image), opened where the reader right-clicks it, long-presses it
  on touch, or presses Shift+F10 / the Menu key while it has focus. Built on
  bits-ui's `ContextMenu`, which owns the menu at the pointer, roving focus,
  typeahead, → / ← for submenus, Escape and outside click to close, and focus
  return. Its children are the same `MenuItem`, `MenuSeparator`,
  `MenuCheckboxItem`, `MenuRadioGroup` / `MenuRadioItem` and `MenuSub` that a
  `DropdownMenu` takes; this component lends them the bits-ui parts through
  context (`menu-parts/`).

  Never the only route to an action. A context menu is invisible until it is
  summoned, and touch screen-reader users (and many keyboard users) never
  discover it. Put every action somewhere visible too: a row's "More"
  `DropdownMenu`, a toolbar.

  The region is the caller's own element: the `trigger` snippet receives
  `props` to spread onto it. Those props make it focusable (`tabindex="0"`,
  which a natively focusable element does not mind; pass a `tabindex` of your
  own after the spread to override it), because browsers fire `contextmenu`
  for the keyboard only on the focused element. Shift+F10 and the Menu key
  are handled here rather than left to the browser, so they open the menu at
  the region's corner the same way everywhere.

  Long press on touch and pen is handled here too, rather than by
  bits-ui's (700 ms, cancelled by any movement): 500 ms held within 10 px.
  A second finger or lifting first cancels it, and for 500 ms after it
  opens the menu a press outside is ignored, so the lifting finger can't
  close it. With the mouse, releasing the right button over an item picks
  it (bits-ui's release-to-pick), except at the very point the menu opened,
  so a right-click whose menu lands under the pointer picks nothing.

  ARIA contract: the content is `role="menu"` named by `label`; the daisyUI
  `menu` `<ul>` and its `<li>`s are `role="none"`, exactly as in
  `DropdownMenu`, so `role="menu"` owns its items. `disabled` lets the
  browser's own context menu show instead.

  Not part of the root barrel: it is its own entry,
  `@thomasfosterau/components/context-menu`, so the menu runtime loads only on
  the pages that use it.
-->
<script module lang="ts">
  /** How long a touch must be held still to open the menu, in milliseconds. */
  export const LONG_PRESS_MS = 500;
</script>

<script lang="ts">
  import { ContextMenu } from 'bits-ui';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import type { Snippet } from 'svelte';
  import { menuParts } from './menu-parts/parts.ts';
  import { setMenuParts } from './menu-parts/menu-parts.ts';
  import MenuPanel from './menu-parts/MenuPanel.svelte';

  interface Props {
    /** Accessible name of the open menu ("Actions for Rosa canina"). */
    label: string;
    /** Whether the menu is open. Bindable. */
    open?: boolean | undefined;
    /**
     * Turn the menu off; the browser's own context menu shows instead.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /** Extra classes on the `<ul class="menu">`. */
    class?: string | undefined;
    /** The region the menu belongs to — the caller's own element, spreading `props`. */
    trigger: Snippet<[{ props: Record<string, unknown> }]>;
    /** The menu's items. */
    children: Snippet<[]>;
  }

  let {
    label,
    open = $bindable(false),
    disabled = false,
    class: className,
    trigger,
    children,
  }: Props = $props();

  const context = getComponentsContext();
  setMenuParts(menuParts('context'));

  // Shift+F10 and the Menu key: open at the region's bottom-left corner by
  // dispatching the `contextmenu` event bits-ui's trigger listens for.
  // `preventDefault` stops the browser from generating its own as well.
  /** Open bits-ui's menu at a point, through the `contextmenu` event its trigger listens for. */
  function openAt(region: HTMLElement, x: number, y: number): void {
    region.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }),
    );
  }

  const openFromKeyboard = (event: KeyboardEvent): void => {
    if (disabled) return;
    const isMenuKey = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
    if (!isMenuKey) return;
    event.preventDefault();
    const region = event.currentTarget;
    if (!(region instanceof HTMLElement)) return;
    const rect = region.getBoundingClientRect();
    openAt(region, rect.left, rect.bottom);
  };

  const LONG_PRESS_SLOP = 10;
  const RELEASE_SLOP = 4;

  let press: { id: number; x: number; y: number; timer: ReturnType<typeof setTimeout> } | undefined;
  /** When a long press last opened the menu. */
  let longPressedAt = -Infinity;
  /** Where a right-click opened the menu, until the next press inside it. */
  let origin: { x: number; y: number } | undefined;

  function cancelPress(): void {
    if (press !== undefined) clearTimeout(press.timer);
    press = undefined;
  }

  type Handler<E extends Event> = ((event: E) => void) | undefined;

  const mouse = (event: PointerEvent): boolean => event.pointerType === 'mouse';

  /** bits-ui's trigger props, with touch and pen long presses taken over. */
  function triggerProps(props: Record<string, unknown>): Record<string, unknown> {
    const bits = {
      contextmenu: props['oncontextmenu'] as Handler<MouseEvent>,
      down: props['onpointerdown'] as Handler<PointerEvent>,
      move: props['onpointermove'] as Handler<PointerEvent>,
      up: props['onpointerup'] as Handler<PointerEvent>,
      cancel: props['onpointercancel'] as Handler<PointerEvent>,
    };
    return {
      ...props,
      oncontextmenu: (event: MouseEvent) => {
        cancelPress();
        origin = event.button === 2 ? { x: event.clientX, y: event.clientY } : undefined;
        bits.contextmenu?.(event);
      },
      onpointerdown: (event: PointerEvent) => {
        if (mouse(event)) return bits.down?.(event);
        if (disabled) return;
        // A second finger means a gesture, not a long press.
        if (press !== undefined) return cancelPress();
        const region = event.currentTarget;
        if (!(region instanceof HTMLElement)) return;
        const { pointerId: id, clientX: x, clientY: y } = event;
        const timer = setTimeout(() => {
          press = undefined;
          longPressedAt = performance.now();
          openAt(region, x, y);
        }, LONG_PRESS_MS);
        press = { id, x, y, timer };
      },
      onpointermove: (event: PointerEvent) => {
        if (mouse(event)) return bits.move?.(event);
        if (press?.id !== event.pointerId) return;
        if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > LONG_PRESS_SLOP)
          cancelPress();
      },
      onpointerup: (event: PointerEvent) => (mouse(event) ? bits.up?.(event) : cancelPress()),
      onpointercancel: (event: PointerEvent) =>
        mouse(event) ? bits.cancel?.(event) : cancelPress(),
    };
  }

  /** The finger that long-pressed is still coming up: don't let it close the menu. */
  function onInteractOutside(event: Event): void {
    if (performance.now() - longPressedAt < LONG_PRESS_MS) event.preventDefault();
  }

  /** A right-button release where the menu opened picks nothing. */
  function onpointerupcapture(event: PointerEvent): void {
    const at = origin;
    origin = undefined;
    if (at !== undefined && Math.hypot(event.clientX - at.x, event.clientY - at.y) < RELEASE_SLOP) {
      event.preventDefault();
    }
  }

  function onpointerdowncapture(): void {
    origin = undefined;
  }
</script>

<ContextMenu.Root bind:open dir={readingDirection(context)}>
  <ContextMenu.Trigger {disabled} tabindex={0} onkeydown={openFromKeyboard}>
    {#snippet child({ props })}
      {@render trigger({ props: triggerProps(props) })}
    {/snippet}
  </ContextMenu.Trigger>
  <ContextMenu.Portal>
    <ContextMenu.Content
      aria-label={label}
      class="z-50"
      {onInteractOutside}
      {onpointerupcapture}
      {onpointerdowncapture}
    >
      {#snippet child({ props, wrapperProps })}
        <MenuPanel {props} {wrapperProps}>
          <ul
            role="none"
            class={[
              'menu bg-base-100 rounded-box w-56 p-2 shadow-md forced-colors:border',
              className,
            ]}
          >
            {@render children()}
          </ul>
        </MenuPanel>
      {/snippet}
    </ContextMenu.Content>
  </ContextMenu.Portal>
</ContextMenu.Root>
