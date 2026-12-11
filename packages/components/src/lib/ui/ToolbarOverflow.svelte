<!-- @component
Internal: an overflowing `Toolbar`'s row.
-->
<!--
  The row is `Overflow`'s, carrying the toolbar's root props (its role and
  roving focus). The "More" trigger wraps the `DropdownMenu` trigger as a
  toolbar item, so it is the last arrow-key stop; it keeps the menu's `id`,
  which the menu is labelled by.
-->
<script lang="ts" generics="T extends OverflowEntry">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import Overflow, {
    type OverflowEntry,
    type OverflowItemAttributes,
    type OverflowTrigger,
  } from './Overflow.svelte';

  interface Props {
    /** The toolbar's root props, with the caller's attributes. */
    root: Record<string | symbol, unknown>;
    label: string;
    items: readonly T[];
    item: Snippet<[T, number, OverflowItemAttributes]>;
    moreLabel: string;
    class: ClassValue;
  }

  let { root, label, items, item, moreLabel, class: className }: Props = $props();
</script>

{#snippet trigger({ props, text }: OverflowTrigger)}
  <button {...props} data-roving-item>{text}</button>
{/snippet}

<Overflow {...root} aria-label={label} {items} {item} {moreLabel} {trigger} class={className} />
