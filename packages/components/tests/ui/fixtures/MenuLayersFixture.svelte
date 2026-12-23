<script lang="ts">
  import DropdownMenu from '../../../src/lib/ui/DropdownMenu.svelte';
  import MenuItem from '../../../src/lib/ui/MenuItem.svelte';
  import MenuSub from '../../../src/lib/ui/MenuSub.svelte';

  let { onSelect }: { onSelect: () => void } = $props();
</script>

<DropdownMenu label="Actions">
  {#snippet trigger({ props })}
    <button {...props} type="button">Actions</button>
  {/snippet}
  <MenuSub label="Move to">
    <MenuItem {onSelect}>Bed 1</MenuItem>
  </MenuSub>
</DropdownMenu>
