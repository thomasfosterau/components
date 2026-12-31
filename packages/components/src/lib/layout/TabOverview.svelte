<!-- @component
A Safari-style overview of an app's open tabs: the current page zooms out into a grid of `TabCard`s, and back into the tab the reader picks.
-->
<!--
  TabOverview — router-agnostic, like `NavigationStack`: it shows `tabs`
  and reports picks, closes and new tabs; the app switches pages. While
  closed it renders `children` (the current page) and nothing else. Open,
  the page stays mounted but hidden, so its state survives, and the grid
  takes its place.

  The zoom is a view transition between the page and its card, which share
  `TAB_ZOOM_NAME` on either side of it. Where the browser lacks view
  transitions, or the reader prefers reduced motion, the grid fades in
  instead. Call `show()` (through `bind:this`) or `withTabZoom` to open it
  with the zoom; setting `open` directly opens it without one.

  ARIA contract: a labelled list of buttons, one per tab, one Tab stop for
  the grid. The arrows move through it in two dimensions (mirrored in RTL),
  Home and End go to the ends, Enter opens a tab, Delete or Backspace closes
  it, and Escape goes back to the current tab. Each card's close button
  is out of the Tab order (Delete does the same) but stays in the
  accessibility tree for touch screen readers. A card swiped sideways past a
  third of its width closes (`TabSwipeItem`).
-->
<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { flushSync, tick, type Snippet } from 'svelte';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import ConfirmButton from '../ui/ConfirmButton.svelte';
  import TabCard from './TabCard.svelte';
  import TabSwipeItem from './TabSwipeItem.svelte';
  import {
    canZoom,
    columnsOf,
    gridTarget,
    TAB_ZOOM_NAME,
    withTabZoom,
    type AppTabCard,
  } from './app-tabs.ts';

  interface Props {
    /** The open tabs, in order. */
    tabs: readonly AppTabCard[];
    /** The id of the tab the reader is on. */
    current: string;
    /**
     * Whether the overview shows. Bindable.
     * @defaultValue `false`
     */
    open?: boolean | undefined;
    /** The current page, shown while the overview is closed. */
    children: Snippet;
    /** A tab was picked; switch to it. The zoom waits for a returned promise, so the new page is in place before it zooms in. */
    onpick?: ((id: string) => void | Promise<void>) | undefined;
    /** A tab was closed; drop it from `tabs`. */
    onclose?: ((id: string) => void) | undefined;
    /** Open a new tab; switch to it. The zoom waits for a returned promise. Without it, there is no New tab card. */
    onnew?: (() => void | Promise<void>) | undefined;
    /** Close every tab. Without it, there is no Close all button. */
    oncloseall?: (() => Promise<unknown>) | undefined;
    /** A card's face. Defaults to `TabCard`. */
    card?: Snippet<[AppTabCard, boolean]> | undefined;
    /**
     * Names the grid of tabs.
     * @defaultValue `'Open tabs'`
     */
    label?: string | undefined;
    /**
     * The button that goes back to the current tab.
     * @defaultValue `'Done'`
     */
    doneLabel?: string | undefined;
    /**
     * The New tab card.
     * @defaultValue `'New tab'`
     */
    newTabLabel?: string | undefined;
    /**
     * Names a card's close button, from the tab's title.
     * @defaultValue `` (title) => `Close ${title}` ``
     */
    closeTabLabel?: ((title: string) => string) | undefined;
    /**
     * The Close all button.
     * @defaultValue `'Close all'`
     */
    closeAllLabel?: string | undefined;
    /**
     * The question Close all asks first.
     * @defaultValue `'Close every tab?'`
     */
    closeAllMessage?: string | undefined;
    /**
     * Close all's confirm button.
     * @defaultValue `'Close all tabs'`
     */
    closeAllConfirmLabel?: string | undefined;
    /**
     * Close all's cancel button.
     * @defaultValue `'Cancel'`
     */
    cancelLabel?: string | undefined;
    /** Extra classes on the overview, merged last. */
    class?: string | undefined;
  }

  let {
    tabs,
    current,
    open = $bindable(false),
    children,
    onpick,
    onclose,
    onnew,
    oncloseall,
    card,
    label = 'Open tabs',
    doneLabel = 'Done',
    newTabLabel = 'New tab',
    closeTabLabel = (title: string) => `Close ${title}`,
    closeAllLabel = 'Close all',
    closeAllMessage = 'Close every tab?',
    closeAllConfirmLabel = 'Close all tabs',
    cancelLabel = 'Cancel',
    class: className,
  }: Props = $props();

  const context = getComponentsContext();
  /** A card in the grid: a tab's id, or `null` for the New tab card. */
  type Entry = string | null;
  const NEW_TAB: Entry = null;

  let grid: HTMLElement | null = $state(null);
  /** The tab whose card carries the zoom's name: the one zooming in or out. */
  let zoomTarget: string | undefined = $state();
  /** The grid's one Tab stop. */
  let active: Entry | undefined = $state();

  const entries = $derived<readonly Entry[]>([
    ...tabs.map((tab) => tab.id),
    ...(onnew === undefined ? [] : [NEW_TAB]),
  ]);
  const stop = $derived(
    active !== undefined && entries.includes(active)
      ? active
      : (entries.find((entry) => entry === current) ?? entries[0]),
  );
  /** The grid's one Tab stop is 0; every other card is -1. */
  const tabIndexOf = (entry: Entry): number => (entry === stop ? 0 : -1);
  const zoomName = (named: boolean): string | undefined =>
    named && canZoom() ? TAB_ZOOM_NAME : undefined;

  /** Opens the overview, zooming the current page out into its card. */
  export async function show(): Promise<void> {
    zoomTarget = current;
    active = current;
    await withTabZoom(() => {
      open = true;
    });
    await focusEntry(current);
  }

  /** Zooms into `id`'s card and closes the overview, after `switchTo` puts its page in place. */
  function zoomInto(id: string, switchTo: () => void | Promise<void>): Promise<void> {
    zoomTarget = id;
    flushSync();
    return withTabZoom(async () => {
      open = false;
      flushSync();
      await switchTo();
    });
  }

  const pick = (id: string): Promise<void> => zoomInto(id, () => onpick?.(id));
  const done = (): Promise<void> => zoomInto(current, () => undefined);

  function newTab(): void {
    if (onnew === undefined) return;
    zoomTarget = undefined;
    void withTabZoom(async () => {
      open = false;
      flushSync();
      await onnew();
    });
  }

  /** Closes a tab, and moves focus to the card that takes its place. */
  async function close(id: string): Promise<void> {
    const index = entries.indexOf(id);
    onclose?.(id);
    await tick();
    const next = entries[Math.min(index, entries.length - 1)];
    if (next !== undefined) await focusEntry(next);
  }

  async function focusEntry(entry: Entry): Promise<void> {
    active = entry;
    await tick();
    const index = entries.indexOf(entry);
    grid?.querySelectorAll<HTMLElement>('[data-tab-entry]')[index]?.focus();
  }

  function onkeydown(event: KeyboardEvent): void {
    if (grid === null || stop === undefined) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      void done();
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && typeof stop === 'string') {
      event.preventDefault();
      void close(stop);
      return;
    }
    const index = entries.indexOf(stop);
    const to = gridTarget(
      event.key,
      index,
      entries.length,
      columnsOf(grid),
      readingDirection(context, grid),
    );
    const entry = to === undefined ? undefined : entries[to];
    if (entry === undefined) return;
    event.preventDefault();
    void focusEntry(entry);
  }
</script>

{#snippet defaultCard(tab: AppTabCard, isCurrent: boolean)}
  <TabCard {tab} current={isCurrent} />
{/snippet}

<div hidden={open} style:view-transition-name={zoomName(!open)}>
  {@render children()}
</div>

{#if open}
  <section
    aria-label={label}
    class={[
      'bg-base-200 min-h-dvh p-4 transition-opacity duration-200 starting:opacity-0',
      className,
    ]}
  >
    <div class="mb-4 flex flex-wrap items-center gap-2">
      {#if oncloseall}
        <ConfirmButton
          action={oncloseall}
          idleLabel={closeAllLabel}
          confirmMessage={closeAllMessage}
          confirmLabel={closeAllConfirmLabel}
          {cancelLabel}
        />
      {/if}
      <button type="button" class="btn btn-primary ms-auto" onclick={() => void done()}>
        {doneLabel}
      </button>
    </div>
    <ul
      bind:this={grid}
      aria-label={label}
      class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    >
      {#each tabs as tab (tab.id)}
        {const isCurrent = $derived(tab.id === current)}
        <TabSwipeItem onclose={() => void close(tab.id)}>
          <button
            type="button"
            data-tab-entry
            {onkeydown}
            tabindex={tabIndexOf(tab.id)}
            aria-current={isCurrent || undefined}
            aria-keyshortcuts="Delete"
            class="rounded-box block h-full w-full"
            style:view-transition-name={zoomName(zoomTarget === tab.id)}
            onfocus={() => (active = tab.id)}
            onclick={() => void pick(tab.id)}
          >
            {@render (card ?? defaultCard)(tab, isCurrent)}
          </button>
          <button
            type="button"
            tabindex="-1"
            aria-label={closeTabLabel(tab.title)}
            class="btn btn-circle btn-xs absolute end-2 top-2"
            onclick={() => void close(tab.id)}
          >
            <X aria-hidden="true" class="size-3" />
          </button>
        </TabSwipeItem>
      {/each}
      {#if onnew}
        <li>
          <button
            type="button"
            data-tab-entry
            {onkeydown}
            tabindex={tabIndexOf(NEW_TAB)}
            class="border-base-300 rounded-box flex aspect-video h-full w-full flex-col items-center justify-center gap-2 border-2 border-dashed"
            onfocus={() => (active = NEW_TAB)}
            onclick={newTab}
          >
            <Plus aria-hidden="true" />
            {newTabLabel}
          </button>
        </li>
      {/if}
    </ul>
  </section>
{/if}
