<!-- @component
Internal: the bits-ui item a `MenuItem` renders inside a `DropdownMenu` or `ContextMenu`.
-->
<!--
  Rendered through `bits-ui`'s `DropdownMenu.Item` `child` snippet, so the
  element is still the caller's own `<a>` or `<button>` — carrying bits-ui's
  `role="menuitem"`, its focus management and its selection handling. The
  `<li>` is `role="none"` so it does not sit between `role="menu"` and
  `role="menuitem"`. Lent to `MenuItem` through `menu-parts.ts`.
  `DropdownMenu.Item` is bits-ui's shared `bits/menu` item, the same
  component as `ContextMenu.Item`, so this part serves both menus.
-->
<script lang="ts">
  import { DropdownMenu } from 'bits-ui';
  import { safeHref } from '../../links/safe-href.ts';
  import { FilteredItem } from './menu-filter.svelte.ts';
  import type { ItemPartProps } from './menu-parts.ts';

  let {
    href,
    current,
    disabled,
    onSelect,
    class: className,
    itemClass,
    keyshortcuts,
    label,
  }: ItemPartProps = $props();

  const filter = new FilteredItem();
</script>

<li role="none" class={className} hidden={filter.hidden} {@attach filter.register}>
  <DropdownMenu.Item disabled={disabled || filter.hidden} {onSelect}>
    {#snippet child({ props })}
      {#if href === undefined}
        <button
          {...props}
          type="button"
          class={itemClass}
          aria-keyshortcuts={keyshortcuts}
        >
          {@render label()}
        </button>
      {:else}
        <a
          {...props}
          href={safeHref(href)}
          class={itemClass}
          aria-current={current ? 'page' : undefined}
          aria-keyshortcuts={keyshortcuts}
        >
          {@render label()}
        </a>
      {/if}
    {/snippet}
  </DropdownMenu.Item>
</li>
