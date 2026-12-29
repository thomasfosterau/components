<!-- @component
An application menu behind a trigger — a bits-ui dropdown of `MenuItem`s styled as a daisyUI `menu`.
-->
<!--
  DropdownMenu — an application menu: bits-ui's `DropdownMenu`, which owns
  `aria-haspopup`/`aria-expanded` on the trigger, arrow-key roving focus,
  typeahead, Escape to close and focus return. The daisyUI `menu` styling is
  applied to a `<ul>` INSIDE the content; that list and its items' `<li>`
  wrappers carry `role="none"` so the presentation layer does not come
  between `role="menu"` and its `role="menuitem"` children in the
  accessibility tree.

  It is a separate component from `Menu` (site navigation) so that bits-ui's
  dropdown runtime is reached only by an app that actually renders a
  dropdown: `Menu`, `MenuItem`, `MenuSeparator` and `Sidebar` import nothing
  from bits-ui. The children are the same `MenuItem` /
  `MenuSeparator` a `Menu` takes; this component lends them its bits-ui item
  and separator parts through context (`menu-parts/menu-parts.ts`), and
  the same for `MenuCheckboxItem`, `MenuRadioGroup`, `MenuRadioItem` and
  `MenuSub`.

  `filterable` puts a search box above the items: typing hides the items
  whose text doesn't contain the query (they also leave the arrow-key
  order), with a `role="status"` line when none match. Focus starts in the
  box; ↓ moves into the items, and typeahead stays off while typing. The
  query clears when the menu closes. Items inside a submenu aren't
  filtered; the submenu's own trigger is, by its label.

  `openOnHover` opens the menu after `openDelay` when a mouse rests on the
  trigger and closes it `closeDelay` after the pointer leaves both trigger
  and menu. A hover-opened menu leaves focus where it was and doesn't lock
  scrolling; clicking the trigger then pins it open as a click would have.
  Keyboard and touch work as without it.
-->
<script lang="ts">
  import { DropdownMenu } from 'bits-ui';
  import { SvelteSet } from 'svelte/reactivity';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import type { Snippet } from 'svelte';
  import { matches, setMenuFilter } from './menu-parts/menu-filter.svelte.ts';
  import { menuParts } from './menu-parts/parts.ts';
  import { setMenuParts } from './menu-parts/menu-parts.ts';
  import MenuPanel from './menu-parts/MenuPanel.svelte';

  interface Props {
    /** Accessible name of the open menu. */
    label: string;
    /** Whether the menu is open. Bindable. */
    open?: boolean | undefined;
    /**
     * Which side of the trigger the menu opens on.
     * @defaultValue `'bottom'`
     */
    side?: 'top' | 'right' | 'bottom' | 'left' | undefined;
    /**
     * Alignment against the trigger.
     * @defaultValue `'end'`
     */
    align?: 'start' | 'center' | 'end' | undefined;
    /**
     * Put a search box above the items that hides the ones not matching.
     * @defaultValue `false`
     */
    filterable?: boolean | undefined;
    /**
     * The search box's accessible name and placeholder.
     * @defaultValue `'Filter'`
     */
    filterLabel?: string | undefined;
    /**
     * Shown, and announced, when nothing matches the query.
     * @defaultValue `'No matches'`
     */
    emptyLabel?: string | undefined;
    /**
     * Open when a mouse rests on the trigger, and close after it leaves.
     * @defaultValue `false`
     */
    openOnHover?: boolean | undefined;
    /**
     * Milliseconds a mouse rests on the trigger before `openOnHover` opens it.
     * @defaultValue `100`
     */
    openDelay?: number | undefined;
    /**
     * Milliseconds after the pointer leaves before a hover-opened menu closes.
     * @defaultValue `300`
     */
    closeDelay?: number | undefined;
    /** Extra classes on the `<ul class="menu">`. */
    class?: string | undefined;
    /** The trigger — the caller's own element, spreading `props`. */
    trigger?: Snippet<[{ props: Record<string, unknown> }]> | undefined;
    /** The `MenuItem`s. */
    children: Snippet<[]>;
  }

  let {
    label,
    open = $bindable(false),
    side = 'bottom',
    align = 'end',
    filterable = false,
    filterLabel = 'Filter',
    emptyLabel = 'No matches',
    openOnHover = false,
    openDelay = 100,
    closeDelay = 300,
    class: className,
    trigger,
    children,
  }: Props = $props();

  const context = getComponentsContext();
  setMenuParts(menuParts('dropdown'));

  let text = $state('');
  const query = $derived(text.trim().toLocaleLowerCase());
  const items = new SvelteSet<HTMLElement>();
  setMenuFilter({
    get query() {
      return filterable ? query : '';
    },
    items,
  });
  const empty = $derived(query !== '' && ![...items].some((item) => matches(item, query)));
  let input = $state<HTMLInputElement | null>(null);
  // With a search box the frame moves out to the content, around box and list.
  const listClass = $derived(
    filterable
      ? 'menu w-full p-2'
      : 'menu bg-base-100 rounded-box w-56 p-2 shadow-md forced-colors:border',
  );

  /** Opened by a resting mouse, and not yet pinned by a click. */
  let byHover = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function schedule(next: boolean, delay: number): void {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (next === open) return;
      byHover = next;
      open = next;
    }, delay);
  }

  function onOpenChange(next: boolean): void {
    clearTimeout(timer);
    if (!next) {
      byHover = false;
      text = '';
    }
  }

  const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';

  /** bits-ui's trigger props, plus the hover handlers when `openOnHover`. */
  function triggerProps(props: Record<string, unknown>): Record<string, unknown> {
    if (!openOnHover) return props;
    const press = props['onpointerdown'] as ((event: PointerEvent) => void) | undefined;
    return {
      ...props,
      onpointerenter: (event: PointerEvent) => {
        if (isMouse(event)) schedule(true, openDelay);
      },
      onpointerleave: (event: PointerEvent) => {
        if (isMouse(event)) leave(event);
      },
      onpointerdown: (event: PointerEvent) => {
        clearTimeout(timer);
        // A click on a hover-opened menu pins it rather than closing it.
        if (byHover && open) {
          byHover = false;
          return;
        }
        press?.(event);
      },
    };
  }

  function stayOpen(event: PointerEvent): void {
    if (isMouse(event)) clearTimeout(timer);
  }

  /** Close a hover-opened menu once the pointer has left; a hover that never opened it is cancelled. */
  function leave(event: PointerEvent): void {
    if (!isMouse(event)) return;
    if (byHover) schedule(false, closeDelay);
    else if (!open) clearTimeout(timer);
  }

  function onOpenAutoFocus(event: Event): void {
    if (byHover) event.preventDefault();
    else if (filterable) {
      event.preventDefault();
      // The box isn't bound yet when the focus scope mounts.
      requestAnimationFrame(() => input?.focus());
    }
  }

  /** Keep typing (and typeahead) in the box; ↓ and ↑ move to the first or last matching item. */
  function onFilterKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Tab') return;
    event.stopPropagation();
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const menu = input?.closest('[role="menu"]');
    const candidates = menu?.querySelectorAll<HTMLElement>(
      '[role^="menuitem"]:not([data-disabled])',
    );
    const target =
      event.key === 'ArrowDown' ? candidates?.[0] : candidates?.[candidates.length - 1];
    target?.focus();
  }
</script>

<DropdownMenu.Root bind:open {onOpenChange} dir={readingDirection(context)}>
  {#if trigger}
    <DropdownMenu.Trigger>
      {#snippet child({ props })}
        {@render trigger({ props: triggerProps(props) })}
      {/snippet}
    </DropdownMenu.Trigger>
  {/if}
  <DropdownMenu.Portal>
    <DropdownMenu.Content
      {side}
      {align}
      sideOffset={8}
      aria-label={label}
      preventScroll={!byHover}
      {onOpenAutoFocus}
      onpointerenter={stayOpen}
      onpointerleave={leave}
      class={['z-50', filterable && 'bg-base-100 rounded-box w-56 shadow-md forced-colors:border']}
    >
      {#snippet child({ props, wrapperProps })}
        <MenuPanel {props} {wrapperProps}>
          {#if filterable}
            <div class="px-2 pt-2">
              <input
                bind:this={input}
                bind:value={text}
                type="search"
                class="input input-sm w-full"
                aria-label={filterLabel}
                placeholder={filterLabel}
                autocomplete="off"
                onkeydown={onFilterKeydown}
              />
            </div>
          {/if}
          <ul role="none" class={[listClass, className]}>
            {@render children()}
          </ul>
          {#if filterable}
            <p role="status" class="text-base-content/60 px-4 pb-2 text-sm empty:hidden">
              {empty ? emptyLabel : ''}
            </p>
          {/if}
        </MenuPanel>
      {/snippet}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
