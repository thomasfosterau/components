<!-- @component
Internal: the bits-ui separator a `MenuSeparator` renders inside a `DropdownMenu` or `ContextMenu`.
-->
<!--
  bits-ui's own separator carries `role="separator"` and keeps it out of the
  menu's arrow-key navigation; the `role="none"` `<li>` keeps the
  presentational list item out of the accessibility tree. Lent to
  `MenuSeparator` through `menu-parts.ts`.
-->
<script lang="ts">
  import { DropdownMenu } from 'bits-ui';
  import { filtering } from './menu-filter.svelte.ts';
  import type { SeparatorPartProps } from './menu-parts.ts';

  let { class: className }: SeparatorPartProps = $props();

  const isFiltering = filtering();
</script>

<li role="none" hidden={isFiltering()}>
  <DropdownMenu.Separator
    class={['bg-base-content/10 pointer-events-none my-1 h-px p-0', className]}
  />
</li>
