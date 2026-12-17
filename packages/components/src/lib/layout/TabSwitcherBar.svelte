<!-- @component
A bottom toolbar for an app's own tabs, as mobile Safari's address bar: swipe it sideways to move to the neighbouring tab, tap the count for the overview, long-press it for New tab and Close tab.
-->
<!--
  TabSwitcherBar — router-agnostic, like `TabOverview`: it reports moves and
  leaves the switching to the app.

  The middle of the bar is a scroll-snapping strip of the tabs' titles, one
  per stop, so the neighbouring tab follows the finger and a short swipe
  springs back by itself. When the strip settles on another tab, the page
  changes inside a view transition that slides it the same way
  (`withTabSlide`), or fades it under reduced motion. Previous and next
  buttons do the same for pointers and keyboards. Right to left, the strip
  and the buttons mirror.

  The count button opens the overview; a long press, a right click or the
  context-menu key opens its menu (New tab, Close tab), and so does ↓, as
  for any menu button.

  With a `HotkeyProvider` above it, it registers its shortcuts: `g t` next
  tab and `g T` previous (as in Vim), `t o` overview, `t n` new tab, `t x`
  close tab. Sequences, because every modifier chord worth having (Ctrl+Tab,
  Ctrl+W, Alt+arrows) is the browser's.
-->
<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { tryGetHotkeyRegistry } from '../hotkeys/context.svelte.ts';
  import type { CommandAction, HotkeyTrigger } from '../hotkeys/types.ts';
  import DropdownMenu from '../ui/DropdownMenu.svelte';
  import MenuItem from '../ui/MenuItem.svelte';
  import { withTabSlide, type AppTabCard } from './app-tabs.ts';

  /** The bar's keyboard shortcuts; `false` leaves one out. */
  export interface TabShortcuts {
    readonly next?: HotkeyTrigger | false | undefined;
    readonly previous?: HotkeyTrigger | false | undefined;
    readonly overview?: HotkeyTrigger | false | undefined;
    readonly newTab?: HotkeyTrigger | false | undefined;
    readonly closeTab?: HotkeyTrigger | false | undefined;
  }

  interface Props {
    /** The open tabs, in order. */
    tabs: readonly AppTabCard[];
    /** The id of the tab the reader is on. */
    current: string;
    /** Move to tab `id`. The slide waits for a returned promise, so the new page is in place before it slides in. */
    onswitch: (id: string) => void | Promise<void>;
    /** Open the overview, such as `TabOverview`'s `show()`. */
    onoverview: () => void;
    /** Open a new tab. Without it, the menu has no New tab. */
    onnew?: (() => void) | undefined;
    /** Close tab `id`. Without it, the menu has no Close tab. */
    onclosetab?: ((id: string) => void) | undefined;
    /**
     * The shortcuts registered with a `HotkeyProvider`; `false` registers none.
     * @defaultValue `{ next: ['g', 't'], previous: ['g', 'T'], overview: ['t', 'o'], newTab: ['t', 'n'], closeTab: ['t', 'x'] }`
     */
    shortcuts?: TabShortcuts | false | undefined;
    /**
     * Names the bar.
     * @defaultValue `'Tabs'`
     */
    label?: string | undefined;
    /**
     * Names the count button, from the number of tabs.
     * @defaultValue `` (count) => `Show all tabs (${count})` ``
     */
    overviewLabel?: ((count: number) => string) | undefined;
    /**
     * Names the count button's menu.
     * @defaultValue `'Tab actions'`
     */
    menuLabel?: string | undefined;
    /**
     * The previous-tab button and shortcut.
     * @defaultValue `'Previous tab'`
     */
    previousLabel?: string | undefined;
    /**
     * The next-tab button and shortcut.
     * @defaultValue `'Next tab'`
     */
    nextLabel?: string | undefined;
    /**
     * The new-tab menu item and shortcut.
     * @defaultValue `'New tab'`
     */
    newTabLabel?: string | undefined;
    /**
     * The close-tab menu item and shortcut.
     * @defaultValue `'Close tab'`
     */
    closeTabLabel?: string | undefined;
    /**
     * The overview shortcut, in the hotkey help.
     * @defaultValue `'Show all tabs'`
     */
    showAllLabel?: string | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let {
    tabs,
    current,
    onswitch,
    onoverview,
    onnew,
    onclosetab,
    shortcuts = {},
    label = 'Tabs',
    overviewLabel = (count: number) => `Show all tabs (${count})`,
    menuLabel = 'Tab actions',
    previousLabel = 'Previous tab',
    nextLabel = 'Next tab',
    newTabLabel = 'New tab',
    closeTabLabel = 'Close tab',
    showAllLabel = 'Show all tabs',
    class: className,
  }: Props = $props();

  const LONG_PRESS_MS = 500;

  const context = getComponentsContext();
  let strip: HTMLElement | null = $state(null);
  let menuOpen = $state(false);
  let pressTimer: ReturnType<typeof setTimeout> | undefined;
  let longPressed = false;

  const index = $derived(tabs.findIndex((tab) => tab.id === current));
  const previous = $derived(index > 0 ? tabs[index - 1] : undefined);
  const next = $derived(index >= 0 ? tabs[index + 1] : undefined);

  /** Switches to `tab`, sliding the page toward where it sits. */
  function go(tab: AppTabCard | undefined): void {
    if (tab === undefined || tab.id === current) return;
    const to = tabs.indexOf(tab);
    void withTabSlide(to > index ? 'next' : 'previous', () => onswitch(tab.id));
  }

  /** Which stop the strip rests on: its scroll offset in widths, from the start edge (negative under RTL). */
  function restingIndex(element: HTMLElement): number {
    return Math.round(Math.abs(element.scrollLeft) / Math.max(element.clientWidth, 1));
  }

  function onscrollend(): void {
    if (strip === null) return;
    go(tabs[restingIndex(strip)]);
  }

  /** Keeps the strip on the current tab when it changes by other means. */
  function followCurrent(element: HTMLElement): void {
    const at = index;
    if (at < 0 || restingIndex(element) === at) return;
    const sign = readingDirection(context, element) === 'rtl' ? -1 : 1;
    element.scrollTo({ left: sign * at * element.clientWidth, behavior: 'instant' });
  }

  function onpointerdown(event: PointerEvent): void {
    if (event.button !== 0) return;
    longPressed = false;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => {
      longPressed = true;
      menuOpen = true;
    }, LONG_PRESS_MS);
  }

  const cancelPress = (): void => clearTimeout(pressTimer);

  function onclick(event: MouseEvent): void {
    cancelPress();
    event.preventDefault();
    if (longPressed) longPressed = false;
    else onoverview();
  }

  function oncontextmenu(event: MouseEvent): void {
    event.preventDefault();
    cancelPress();
    menuOpen = true;
  }

  /** Enter and Space open the overview; ↓ and the rest go to the menu trigger. */
  function triggerKeydown(event: KeyboardEvent, forward: unknown): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onoverview();
      return;
    }
    if (typeof forward === 'function') forward(event);
  }

  const DEFAULT_SHORTCUTS = {
    next: ['g', 't'],
    previous: ['g', 'T'],
    overview: ['t', 'o'],
    newTab: ['t', 'n'],
    closeTab: ['t', 'x'],
  } as const satisfies Required<TabShortcuts>;

  /** The actions the shortcuts run, each with its trigger, unless turned off or not offered. */
  function actions(): CommandAction[] {
    if (shortcuts === false) return [];
    const triggers = { ...DEFAULT_SHORTCUTS, ...shortcuts };
    const offered: [keyof TabShortcuts, string, (() => void) | undefined][] = [
      ['next', nextLabel, () => go(next)],
      ['previous', previousLabel, () => go(previous)],
      ['overview', showAllLabel, onoverview],
      ['newTab', newTabLabel, onnew],
      ['closeTab', closeTabLabel, onclosetab && (() => onclosetab(current))],
    ];
    return offered.flatMap(([name, actionLabel, run]) => {
      const trigger = triggers[name];
      return trigger === false || trigger === undefined || run === undefined
        ? []
        : [{ id: `tabs.${name}`, label: actionLabel, run, group: 'navigation', trigger }];
    });
  }

  const registry = tryGetHotkeyRegistry();
  if (registry !== undefined) {
    $effect(() => {
      const batch = actions();
      return untrack(() => registry.register('global', batch));
    });
  }
</script>

<nav aria-label={label} class={['bg-base-100 flex items-center gap-1 p-2', className]}>
  <button
    type="button"
    class="btn btn-ghost btn-square btn-sm"
    aria-label={previousLabel}
    disabled={previous === undefined}
    onclick={() => go(previous)}
  >
    <ChevronLeft aria-hidden="true" class="size-5 rtl:rotate-180" />
  </button>

  <div
    bind:this={strip}
    {@attach followCurrent}
    {onscrollend}
    aria-hidden="true"
    class="flex min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
  >
    {#each tabs as tab (tab.id)}
      <span class="w-full shrink-0 snap-center snap-always truncate px-2 text-center font-medium">
        {tab.title}
      </span>
    {/each}
  </div>

  <button
    type="button"
    class="btn btn-ghost btn-square btn-sm"
    aria-label={nextLabel}
    disabled={next === undefined}
    onclick={() => go(next)}
  >
    <ChevronRight aria-hidden="true" class="size-5 rtl:rotate-180" />
  </button>

  <DropdownMenu label={menuLabel} bind:open={menuOpen} side="top" align="end">
    {#snippet trigger({ props })}
      <button
        {...props}
        type="button"
        class="btn btn-outline btn-sm min-w-9 tabular-nums"
        aria-label={overviewLabel(tabs.length)}
        {onpointerdown}
        onpointerup={cancelPress}
        onpointerleave={cancelPress}
        {onclick}
        {oncontextmenu}
        onkeydown={(event) => triggerKeydown(event, props['onkeydown'])}
      >
        {tabs.length}
      </button>
    {/snippet}
    {#if onnew}
      <MenuItem onSelect={onnew}>{newTabLabel}</MenuItem>
    {/if}
    {#if onclosetab}
      <MenuItem onSelect={() => onclosetab(current)}>{closeTabLabel}</MenuItem>
    {/if}
  </DropdownMenu>
</nav>
