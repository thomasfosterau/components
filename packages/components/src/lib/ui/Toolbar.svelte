<!-- @component
A `role="toolbar"`: one Tab stop, arrow keys between its controls.
-->
<!--
  Toolbar — an editor's formatting row, a table's bulk-action bar, a canvas
  tool palette (APG Toolbar). Its controls are `ToolbarButton`,
  `ToolbarLink`, `ToolbarInput`, `ToolbarToggleGroup` and
  `ToolbarSeparator`, which mark themselves as its items
  (`roving-focus.ts`), so the whole row is ONE Tab stop with arrow keys
  within it. A plain `Button` or a nested `ToggleGroup` inside it would
  each add Tab stops of their own and break that.

  A toolbar is a composite widget. For a cluster of independent actions
  ("Save | Save as… | Discard") where each should be its own Tab stop, use
  `ButtonGroup`.

  ARIA and keyboard contract: `role="toolbar"` named by `label`, with
  `aria-orientation` and a roving tabindex; ← / → (↑ / ↓ when vertical,
  mirrored in RTL), Home / End, wrapping with `loop`. The toolbar takes
  those keys before its controls do, so a menu trigger in a vertical
  toolbar leaves ↑ / ↓ to it and opens with Enter or Space; an arrow with
  Alt, Ctrl, Meta or Shift does nothing. A disabled control stays in the
  arrow-key order, announced as unavailable; `disabled` disables them all.
  The controls share one `TooltipProvider`, so once one tooltip has shown,
  the next button's opens at once.

  `items` and `item` render the controls from data instead of `children`;
  with `overflow` too, those that don't fit move into a trailing "More"
  menu (`Overflow`), whose trigger is the last arrow-key stop. A hidden
  control leaves the arrow-key order, and the Tab stop never sits on one:
  it is the control focused last, else the first one that is shown.
  An overflowing toolbar is horizontal.
-->
<script lang="ts" generics="T extends OverflowEntry">
  import type { Snippet } from 'svelte';
  import { createAttachmentKey } from 'svelte/attachments';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { OverflowEntry, OverflowItemAttributes } from './Overflow.svelte';
  import ItemsOrChildren from './ItemsOrChildren.svelte';
  import { getComponentsContext } from '../context.svelte.ts';
  import { rovingFocus } from './roving-focus.ts';
  import { setToolbarContext } from './toolbar-context.ts';
  import ToolbarOverflow from './ToolbarOverflow.svelte';
  import TooltipProvider from './TooltipProvider.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** Accessible name ("Formatting", "Bulk actions"). */
    label: string;
    /** @defaultValue `'horizontal'` */
    orientation?: 'horizontal' | 'vertical' | undefined;
    /**
     * Arrow keys wrap from the last control to the first.
     * @defaultValue `true`
     */
    loop?: boolean | undefined;
    /** The controls: `ToolbarButton`, `ToolbarLink`, `ToolbarToggleGroup`, `ToolbarSeparator`. Ignored when `items` and `item` are given. */
    children?: Snippet<[]> | undefined;
    /** The controls as data, rendered by `item`: what the "More" menu shows for each, with `overflow`. */
    items?: readonly T[] | undefined;
    /** Render one of `items` as a `ToolbarButton` or `ToolbarLink`, spreading the third argument onto it. */
    item?: Snippet<[T, number, OverflowItemAttributes]> | undefined;
    /**
     * Move the `items` that don't fit into a trailing "More" menu. Horizontal only.
     * @defaultValue `false`
     */
    overflow?: boolean | undefined;
    /**
     * Names the "More" menu button, with `overflow`.
     * @defaultValue `'More'`
     */
    moreLabel?: string | undefined;
    /**
     * Disable every control; they stay in the arrow-key order, as `aria-disabled`.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
  }

  let {
    label,
    orientation = 'horizontal',
    loop = true,
    children,
    items,
    item,
    overflow = false,
    moreLabel = 'More',
    disabled = false,
    class: className,
    ...rest
  }: Props = $props();

  const rowOrientation = $derived(overflow ? 'horizontal' : orientation);
  const rowClass = 'rounded-box bg-base-200 items-center gap-1 p-1';
  const context = getComponentsContext();
  setToolbarContext({ disabled: () => disabled });
  const roving = createAttachmentKey();

  const root = $derived({
    ...rest,
    role: 'toolbar',
    'aria-orientation': rowOrientation,
    'data-orientation': rowOrientation,
    'data-disabled': disabled ? '' : undefined,
    [roving]: rovingFocus({ orientation: rowOrientation, loop, context }),
  });
</script>

<TooltipProvider>
  {#if overflow && items !== undefined && item !== undefined}
    <ToolbarOverflow {root} {label} {items} {item} {moreLabel} class={[rowClass, className]} />
  {:else}
    <div
      {...root}
      aria-label={label}
      class={['inline-flex', rowClass, rowOrientation === 'vertical' && 'flex-col', className]}
    >
      <ItemsOrChildren {items} {item} {children} />
    </div>
  {/if}
</TooltipProvider>
