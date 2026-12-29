<!-- @component
Internal: the bits-ui submenu a `MenuSub` renders inside a `DropdownMenu` or `ContextMenu`.
-->
<!--
  bits-ui's shared `Sub`: the `SubTrigger` is a `role="menuitem"` with
  `aria-haspopup="menu"` that opens on → (← closes and returns to it), and
  the `SubContent` is a `role="menu"` styled exactly as the parent menu's
  list, with the same `role="none"` presentation layer. The chevron is
  `aria-hidden`. Lent through `menu-parts.ts`.
-->
<script lang="ts">
  import { ChevronRight } from '@lucide/svelte';
  import { DropdownMenu } from 'bits-ui';
  import { FilteredItem, setMenuFilter } from './menu-filter.svelte.ts';
  import type { SubPartProps } from './menu-parts.ts';
  import MenuPanel from './MenuPanel.svelte';

  let { label, disabled, class: className, children }: SubPartProps = $props();

  // The submenu's trigger is filtered by its label; the items inside it are not.
  const filter = new FilteredItem();
  setMenuFilter(undefined);
</script>

<li role="none" class={className} hidden={filter.hidden} {@attach filter.register}>
  <DropdownMenu.Sub>
    <DropdownMenu.SubTrigger disabled={disabled || filter.hidden} class="flex justify-between">
      <span>{label}</span>
      <ChevronRight class="size-4" aria-hidden="true" />
    </DropdownMenu.SubTrigger>
    <DropdownMenu.SubContent class="z-50" sideOffset={4}>
      {#snippet child({ props, wrapperProps })}
        <MenuPanel {props} {wrapperProps}>
          <ul
            role="none"
            class="menu bg-base-100 rounded-box w-56 p-2 shadow-md forced-colors:border"
          >
            {@render children()}
          </ul>
        </MenuPanel>
      {/snippet}
    </DropdownMenu.SubContent>
  </DropdownMenu.Sub>
</li>
