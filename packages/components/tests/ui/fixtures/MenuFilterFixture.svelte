<!-- A filterable, hover-capable dropdown with a group, a separator and a submenu. -->
<script lang="ts">
  import DropdownMenu from '../../../src/lib/ui/DropdownMenu.svelte';
  import MenuGroup from '../../../src/lib/ui/MenuGroup.svelte';
  import MenuItem from '../../../src/lib/ui/MenuItem.svelte';
  import MenuSeparator from '../../../src/lib/ui/MenuSeparator.svelte';

  interface Props {
    filterable?: boolean;
    openOnHover?: boolean;
    open?: boolean;
  }

  let { filterable = false, openOnHover = false, open = $bindable(false) }: Props = $props();
</script>

<button type="button">Elsewhere</button>
<DropdownMenu label="Move to" {filterable} {openOnHover} openDelay={20} closeDelay={20} bind:open>
  {#snippet trigger({ props })}
    <button {...props} type="button">Move</button>
  {/snippet}
  <MenuGroup label="Beds" showLabel>
    <MenuItem>North bed</MenuItem>
    <MenuItem>South bed</MenuItem>
  </MenuGroup>
  <MenuSeparator />
  <MenuGroup label="Pots" showLabel>
    <MenuItem>Herb pot</MenuItem>
  </MenuGroup>
</DropdownMenu>
<output data-testid="open">{open ? 'open' : 'closed'}</output>
