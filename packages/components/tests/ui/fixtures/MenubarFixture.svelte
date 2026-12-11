<!-- An editor's menu bar: plain, checkbox and radio items, a submenu, and the bar's open value bound. -->
<script lang="ts">
  import Menubar from '../../../src/lib/ui/Menubar.svelte';
  import MenubarMenu from '../../../src/lib/ui/MenubarMenu.svelte';
  import MenuCheckboxItem from '../../../src/lib/ui/MenuCheckboxItem.svelte';
  import MenuItem from '../../../src/lib/ui/MenuItem.svelte';
  import MenuRadioGroup from '../../../src/lib/ui/MenuRadioGroup.svelte';
  import MenuRadioItem from '../../../src/lib/ui/MenuRadioItem.svelte';
  import MenuSeparator from '../../../src/lib/ui/MenuSeparator.svelte';
  import MenuSub from '../../../src/lib/ui/MenuSub.svelte';

  let { onNew }: { onNew?: (() => void) | undefined } = $props();

  let value = $state('');
  let showGrid = $state(false);
  let zoom = $state('fit');
</script>

<Menubar label="Editor" bind:value>
  <MenubarMenu label="File" value="file">
    <MenuItem onSelect={onNew}>New plan</MenuItem>
    <MenuSeparator />
    <MenuSub label="Export">
      <MenuItem>PNG</MenuItem>
      <MenuItem>SVG</MenuItem>
    </MenuSub>
  </MenubarMenu>
  <MenubarMenu label="View" value="view">
    <MenuCheckboxItem bind:checked={showGrid}>Show grid</MenuCheckboxItem>
    <MenuRadioGroup label="Zoom" bind:value={zoom}>
      <MenuRadioItem value="fit">Fit</MenuRadioItem>
      <MenuRadioItem value="100">100%</MenuRadioItem>
    </MenuRadioGroup>
  </MenubarMenu>
  <MenubarMenu label="Help" disabled>
    <MenuItem>About</MenuItem>
  </MenubarMenu>
</Menubar>

<p data-testid="state">{value || 'none'} {showGrid ? 'grid' : 'no-grid'} {zoom}</p>
<button type="button" onclick={() => (value = 'view')}>Open view</button>
