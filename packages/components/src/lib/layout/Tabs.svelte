<!-- @component
A tab strip that is either a tab widget over panels (`mode="panels"`) or navigation between sibling routes (`mode="links"`).
-->
<!--
  Tabs — one strip, two things.

  `mode="panels"` is a tab WIDGET (APG Tabs): the `tablist`/`tab`/`tabpanel`
  roles, a roving tabindex (`roving-focus.ts`: one Tab stop for the whole
  strip, on the selected tab), Arrow/Home/End movement between tabs, mirrored
  in RTL, and the `aria-controls`/`aria-labelledby` pairing between each tab
  and its panel. A disabled tab is `aria-disabled`: the arrows still reach it,
  so a screen reader finds it, but it never becomes the selected tab.

  `mode="links"` is NAVIGATION between sibling routes that happens to look
  like tabs (First preferences / Two-candidate preferred / Polling places).
  It must NOT be a tab widget: these are separate documents, each with its own
  URL, and a `role="tab"` that navigates lies to a reader about what pressing
  it does. So it is a labelled `<nav>` of ordinary anchors, every one of them
  a Tab stop, with `aria-current="page"` on the one you are on — chosen by
  `value` when the caller tracks it, and otherwise by the components context's
  own current-page check.

  `scrollButtons` wraps the panels tablist in `TabsScroller`.

  Panels mode: `activateOnFocus` (default) selects a tab as the arrows reach
  it; off, the arrows only move focus and Enter or Space selects, for panels
  that are slow to render. `orientation="vertical"` stacks the tabs beside
  the panel and moves the arrows to ↑ / ↓; a scrolling strip is always
  horizontal. A hidden panel stays mounted (`hidden`), so its state
  survives; `keepMounted={false}` renders only the selected one.

  `indicator` slides one underline (`border`) or pill (`box`) to the selected
  tab, placed by the `--active-tab-*` properties the strip measures onto
  itself, and hidden until the first measurement. Every part carries
  `data-activation-direction` (`left`, `right`, `up`, `down`, or `none`
  before the first change): where the new tab sits from the last one, for
  directional panel transitions.

  ARIA contract: panels mode has `aria-selected` on the tabs, `aria-controls`
  to the panel, and arrows and Home/End moving selection; each panel is a
  Tab stop (`tabindex="0"`) named by its tab.
  Links mode is `<nav aria-label>` + `aria-current="page"`. A disabled item in
  links mode is not a link at all (there is nothing to navigate to) but stays
  in the strip as `aria-disabled` text, so the set of sections a reader can
  see does not change as their permissions do.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { resolveSafeHref } from '../links/safe-href.ts';
  import TabsScroller from './TabsScroller.svelte';
  import Overflow, { type OverflowItemAttributes } from '../ui/Overflow.svelte';
  import { rovingFocus } from '../ui/roving-focus.ts';
  import type { Size } from '../ui/tones.ts';
  import {
    tabsSize,
    tabsVariant,
    type ActivationDirection,
    type TabItem,
    type TabsMode,
    type TabsVariant,
  } from './types.ts';

  interface Props {
    /** The tabs, in order: `value` and `label`, plus `href` in `links` mode. */
    items: readonly TabItem[];
    /**
     * `panels` for a tab widget; `links` for navigation between routes.
     * @defaultValue `'panels'`
     */
    mode?: TabsMode | undefined;
    /**
     * The selected value (panels) or the current one (links); `''` means
     * unset — panels then select the first enabled item and links fall back to
     * the context's current-page check. Bindable.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /**
     * Accessible name of the tab list / the navigation landmark.
     * @defaultValue `'Sections'`
     */
    label?: string | undefined;
    /**
     * daisyUI tab style.
     * @defaultValue `'border'`
     */
    variant?: TabsVariant | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: Size | undefined;
    /** One panel's content, in `panels` mode. Without it, no panels render. */
    panel?: Snippet<[TabItem]> | undefined;
    /**
     * In `links` mode, move the tabs that don't fit into a "More" menu; the current tab always stays. `panels` mode ignores it, since a menu item cannot be a `tab`: use `scrollButtons` there.
     * @defaultValue `false`
     */
    overflow?: boolean | undefined;
    /**
     * Names the "More" menu button, with `overflow`.
     * @defaultValue `'More'`
     */
    moreLabel?: string | undefined;
    /**
     * In `panels` mode, scroll a tab list that doesn't fit, with left and right scroll buttons that show only while it overflows. `links` mode ignores it.
     * @defaultValue `false`
     */
    scrollButtons?: boolean | undefined;
    /**
     * Names the button that scrolls the tabs left, with `scrollButtons`.
     * @defaultValue `'Scroll tabs left'`
     */
    scrollLeftLabel?: string | undefined;
    /**
     * Names the button that scrolls the tabs right, with `scrollButtons`.
     * @defaultValue `'Scroll tabs right'`
     */
    scrollRightLabel?: string | undefined;
    /**
     * In `panels` mode, select a tab when the arrow keys reach it. Off, they only move focus, and Enter or Space selects.
     * @defaultValue `true`
     */
    activateOnFocus?: boolean | undefined;
    /**
     * In `panels` mode, lay the tabs out in a column beside the panel, moved with ↑ / ↓. Ignored with `scrollButtons`.
     * @defaultValue `'horizontal'`
     */
    orientation?: 'horizontal' | 'vertical' | undefined;
    /**
     * In `panels` mode, the arrow keys wrap from the last tab to the first.
     * @defaultValue `true`
     */
    loop?: boolean | undefined;
    /**
     * In `panels` mode, keep every panel's content rendered while hidden, so its state survives. Off, only the selected panel renders.
     * @defaultValue `true`
     */
    keepMounted?: boolean | undefined;
    /**
     * In `panels` mode, slide one indicator to the selected tab: an underline with the `border` variant, a pill with `box`. The `lift` variant ignores it.
     * @defaultValue `false`
     */
    indicator?: boolean | undefined;
    /** Extra classes, merged last. */
    class?: string | undefined;
  }

  let {
    items,
    mode = 'panels',
    value = $bindable(''),
    label = 'Sections',
    variant = 'border',
    size = 'md',
    panel,
    overflow = false,
    moreLabel = 'More',
    scrollButtons = false,
    scrollLeftLabel = 'Scroll tabs left',
    scrollRightLabel = 'Scroll tabs right',
    activateOnFocus = true,
    orientation = 'horizontal',
    loop = true,
    keepMounted = true,
    indicator = false,
    class: className,
  }: Props = $props();

  const context = getComponentsContext();

  // The sliding indicator's look, and what it replaces on the tab itself.
  // `lift` shapes the tab, so it has no indicator.
  const indicatorClass: Record<TabsVariant, string> = {
    border:
      'pointer-events-none absolute left-(--active-tab-left) top-[calc(var(--active-tab-top)+var(--active-tab-height)-2px)] h-0.5 w-(--active-tab-width) bg-base-content motion-safe:transition-[left,top,width] motion-safe:duration-200',
    box: 'pointer-events-none absolute left-(--active-tab-left) top-(--active-tab-top) h-(--active-tab-height) w-(--active-tab-width) rounded-field bg-base-100 shadow-sm motion-safe:transition-[left,top,width,height] motion-safe:duration-200',
    lift: '',
  };
  const indicatedTabClass: Record<TabsVariant, string> = {
    border: 'before:hidden!',
    box: 'relative z-1 bg-transparent! shadow-none!',
    lift: '',
  };

  const stripClasses = $derived(['tabs', tabsVariant[variant], tabsSize[size]]);
  const panelsOrientation = $derived(scrollButtons ? 'horizontal' : orientation);
  const vertical = $derived(panelsOrientation === 'vertical');
  const rootClasses = $derived([vertical && 'flex items-start gap-4', className]);
  const indicated = $derived(indicator && variant !== 'lift');
  const listClasses = $derived([...stripClasses, 'relative', vertical && 'flex-col']);
  const panelClass = $derived(vertical ? 'flex-1' : 'py-4');
  const rendersPanel = (item: TabItem): boolean => keepMounted || item.value === selected;

  // A tab widget with nothing selected shows nothing, so panels need a
  // selection from the start; the first ENABLED item, since a disabled one
  // cannot be navigated back to.
  const selected = $derived(
    value !== '' ? value : (items.find((item) => item.disabled !== true)?.value ?? ''),
  );

  let activationDirection: ActivationDirection = $state('none');
  let measured = $state(false);

  const isCurrentLink = (item: TabItem): boolean =>
    value !== ''
      ? value === item.value
      : item.href !== undefined && context.isCurrent(context.href(item.href));

  const uid = $props.id();
  const tabId = (index: number): string => `${uid}-tab-${index}`;
  const panelId = (index: number): string => `${uid}-panel-${index}`;
  const roving = createAttachmentKey();
  const measure = createAttachmentKey();

  /** A tab's role, ids, state and look. */
  function tabAttributes(item: TabItem, index: number): Record<string, unknown> {
    const active = selected === item.value;
    return {
      role: 'tab',
      id: tabId(index),
      'aria-selected': active,
      'aria-controls': panel === undefined ? undefined : panelId(index),
      'aria-disabled': item.disabled === true ? 'true' : undefined,
      'data-value': item.value,
      'data-state': active ? 'active' : 'inactive',
      'data-orientation': panelsOrientation,
      'data-disabled': item.disabled === true ? '' : undefined,
      'data-activation-direction': activationDirection,
      class: [
        'tab text-base-content!',
        active && 'tab-active',
        item.disabled === true && 'tab-disabled',
        indicated && indicatedTabClass[variant],
      ],
    };
  }

  /** A panel's role, ids and state; hidden unless its tab is selected. */
  function panelAttributes(item: TabItem, index: number): Record<string, unknown> {
    const active = selected === item.value;
    return {
      id: panelId(index),
      'aria-labelledby': tabId(index),
      hidden: !active,
      'data-state': active ? 'active' : 'inactive',
      'data-activation-direction': activationDirection,
    };
  }

  /** Selects a tab, unless it is disabled. */
  function select(item: TabItem): void {
    if (item.disabled !== true) value = item.value;
  }

  /** With `activateOnFocus`, an arrow key selects the tab it moves to. */
  function selectFollowsFocus(tab: HTMLElement): void {
    const item = items.find((candidate) => candidate.value === tab.dataset['value']);
    if (activateOnFocus && item !== undefined) select(item);
  }

  /**
   * Which way the selection moved from the tab at `from` to the tab at `to`:
   * down or up a vertical strip, and toward the later or earlier tabs of a
   * horizontal one, which RTL lays out right to left.
   */
  function directionBetween(from: number, to: number, list: HTMLElement): ActivationDirection {
    if (from === to) return 'none';
    const later = to > from;
    if (vertical) return later ? 'down' : 'up';
    const rtl = readingDirection(context, list) === 'rtl';
    return later !== rtl ? 'right' : 'left';
  }

  // The last selected tab's index, outside state: the attachment re-runs on
  // every selection and compares against it.
  let previousIndex: number | undefined;

  /**
   * Measures the selected tab onto the strip as `--active-tab-*` (relative to
   * the strip, so a scrolling strip carries the indicator with it), and
   * records which way the selection moved.
   */
  function trackSelection(list: HTMLElement): () => void {
    const index = items.findIndex((item) => item.value === selected);
    if (previousIndex !== undefined && index !== -1) {
      const moved = directionBetween(previousIndex, index, list);
      if (moved !== 'none') activationDirection = moved;
    }
    if (index !== -1) previousIndex = index;
    const place = (): void => {
      const tab = list.querySelector<HTMLElement>(`#${CSS.escape(tabId(index))}`);
      if (tab === null) return;
      const left = tab.offsetLeft;
      const top = tab.offsetTop;
      const properties: Record<string, number> = {
        left,
        top,
        width: tab.offsetWidth,
        height: tab.offsetHeight,
        right: list.scrollWidth - left - tab.offsetWidth,
        bottom: list.scrollHeight - top - tab.offsetHeight,
      };
      for (const [name, pixels] of Object.entries(properties)) {
        list.style.setProperty(`--active-tab-${name}`, `${pixels}px`);
      }
      measured = true;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }

  const listAttributes = $derived({
    role: 'tablist',
    'aria-label': label,
    'aria-orientation': panelsOrientation,
    'data-orientation': panelsOrientation,
    'data-activation-direction': activationDirection,
    [measure]: trackSelection,
    [roving]: rovingFocus({
      orientation: panelsOrientation,
      loop,
      context,
      preferSelected: true,
      onMove: selectFollowsFocus,
    }),
  });

  const overflowEntries = $derived(
    items.map((item) => ({
      id: item.value,
      label: item.label,
      href: item.href,
      disabled: item.disabled,
      current: item.disabled !== true && isCurrentLink(item),
      item,
    })),
  );
</script>

{#snippet linkTab(item: TabItem, attributes: OverflowItemAttributes)}
  {#if item.disabled === true}
    <span {...attributes} class="tab tab-disabled" aria-disabled="true">{item.label}</span>
  {:else}
    {const current = $derived(isCurrentLink(item))}
    <a
      {...attributes}
      href={resolveSafeHref(item.href ?? '', false, (path) => context.href(path))}
      class={['tab text-base-content!', current && 'tab-active']}
      aria-current={current ? 'page' : undefined}
    >
      {item.label}
    </a>
  {/if}
{/snippet}

{#snippet panelBody(render: Snippet<[TabItem]>, item: TabItem)}
  {#if rendersPanel(item)}{@render render(item)}{/if}
{/snippet}

{#snippet overflowTab(
  entry: (typeof overflowEntries)[number],
  _index: number,
  attributes: OverflowItemAttributes,
)}
  {@render linkTab(entry.item, attributes)}
{/snippet}

{#snippet triggers(style: string | undefined)}
  {#each items as item, index (item.value)}
    <button
      {...tabAttributes(item, index)}
      type="button"
      data-roving-item
      onclick={() => select(item)}
      {style}
    >
      {item.label}
    </button>
  {/each}
  {#if indicated}
    <span
      aria-hidden="true"
      data-tabs-indicator
      data-activation-direction={activationDirection}
      class={[indicatorClass[variant], !measured && 'invisible']}
    ></span>
  {/if}
{/snippet}

{#if mode === 'links' && overflow}
  <nav aria-label={label}>
    <Overflow
      items={overflowEntries}
      item={overflowTab}
      {moreLabel}
      triggerClass="tab"
      class={[...stripClasses, className]}
    />
  </nav>
{:else if mode === 'links'}
  <nav aria-label={label} class={[...stripClasses, className]}>
    {#each items as item (item.value)}
      {@render linkTab(item, {})}
    {/each}
  </nav>
{:else}
  <div class={rootClasses} data-activation-direction={activationDirection}>
    {#if scrollButtons}
      <TabsScroller
        class={stripClasses}
        {label}
        {scrollLeftLabel}
        {scrollRightLabel}
        {selected}
        {items}
        {listAttributes}
      >
        {@render triggers('flex-shrink: 0;')}
      </TabsScroller>
    {:else}
      <div {...listAttributes} class={listClasses}>
        {@render triggers(undefined)}
      </div>
    {/if}
    {#if panel}
      {#each items as item, index (item.value)}
        <div {...panelAttributes(item, index)} role="tabpanel" tabindex="0" class={panelClass}>
          {@render panelBody(panel, item)}
        </div>
      {/each}
    {/if}
  </div>
{/if}
