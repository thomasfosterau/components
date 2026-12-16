<!-- @component
A tab strip that is either a tab widget over panels (`mode="panels"`) or navigation between sibling routes (`mode="links"`).
-->
<!--
  Tabs — one strip, two things.

  `mode="panels"` is a tab WIDGET (APG Tabs): the `tablist`/`tab`/`tabpanel`
  roles, a roving tabindex (`roving-focus.ts`: one Tab stop for the whole
  strip, on the selected tab), Arrow/Home/End movement between tabs, mirrored
  in RTL, and the `aria-controls`/`aria-labelledby` pairing between each tab
  and its panel. A disabled tab is natively `disabled`, so the arrows skip it.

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
  import { getComponentsContext } from '../context.svelte.ts';
  import { resolveSafeHref } from '../links/safe-href.ts';
  import TabsScroller from './TabsScroller.svelte';
  import Overflow, { type OverflowItemAttributes } from '../ui/Overflow.svelte';
  import { rovingFocus } from '../ui/roving-focus.ts';
  import type { Size } from '../ui/tones.ts';
  import { tabsSize, tabsVariant, type TabItem, type TabsMode, type TabsVariant } from './types.ts';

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
    class: className,
  }: Props = $props();

  const context = getComponentsContext();

  const stripClasses = $derived(['tabs', tabsVariant[variant], tabsSize[size]]);
  const panelsOrientation = $derived(scrollButtons ? 'horizontal' : orientation);
  const vertical = $derived(panelsOrientation === 'vertical');
  const rootClasses = $derived([vertical && 'flex items-start gap-4', className]);
  const listClasses = $derived([...stripClasses, vertical && 'flex-col']);
  const panelClass = $derived(vertical ? 'flex-1' : 'py-4');
  const rendersPanel = (item: TabItem): boolean => keepMounted || item.value === selected;

  // A tab widget with nothing selected shows nothing, so panels need a
  // selection from the start; the first ENABLED item, since a disabled one
  // cannot be navigated back to.
  const selected = $derived(
    value !== '' ? value : (items.find((item) => item.disabled !== true)?.value ?? ''),
  );

  const isCurrentLink = (item: TabItem): boolean =>
    value !== ''
      ? value === item.value
      : item.href !== undefined && context.isCurrent(context.href(item.href));

  const uid = $props.id();
  const tabId = (index: number): string => `${uid}-tab-${index}`;
  const panelId = (index: number): string => `${uid}-panel-${index}`;
  const roving = createAttachmentKey();

  /** A tab's role, ids, state and look. */
  function tabAttributes(item: TabItem, index: number): Record<string, unknown> {
    const active = selected === item.value;
    return {
      role: 'tab',
      id: tabId(index),
      'aria-selected': active,
      'aria-controls': panel === undefined ? undefined : panelId(index),
      'data-value': item.value,
      'data-state': active ? 'active' : 'inactive',
      'data-orientation': panelsOrientation,
      disabled: item.disabled === true,
      class: ['tab', active && 'tab-active'],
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
    };
  }

  /** With `activateOnFocus`, an arrow key selects the tab it moves to. */
  function selectFollowsFocus(tab: HTMLElement): void {
    const next = tab.dataset['value'];
    if (activateOnFocus && next !== undefined) value = next;
  }

  const listAttributes = $derived({
    role: 'tablist',
    'aria-label': label,
    'aria-orientation': panelsOrientation,
    'data-orientation': panelsOrientation,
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
    {@const current = isCurrentLink(item)}
    <a
      {...attributes}
      href={resolveSafeHref(item.href ?? '', false, (path) => context.href(path))}
      class={['tab', current && 'tab-active']}
      aria-current={current ? 'page' : undefined}
    >
      {item.label}
    </a>
  {/if}
{/snippet}

{#snippet panelBody(render: Snippet<[TabItem]>, item: TabItem)}
  {#if rendersPanel(item)}{@render render(item)}{/if}
{/snippet}

{#snippet overflowTab(entry: (typeof overflowEntries)[number], _index: number, attributes: OverflowItemAttributes)}
  {@render linkTab(entry.item, attributes)}
{/snippet}

{#snippet triggers(style: string | undefined)}
  {#each items as item, index (item.value)}
    <button
      {...tabAttributes(item, index)}
      type="button"
      data-roving-item
      onclick={() => (value = item.value)}
      {style}
    >
      {item.label}
    </button>
  {/each}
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
  <div class={rootClasses}>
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
