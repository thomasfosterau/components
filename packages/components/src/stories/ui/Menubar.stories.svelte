<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Menubar from '../../lib/ui/Menubar.svelte';
  import MenubarMenu from '../../lib/ui/MenubarMenu.svelte';
  import MenuCheckboxItem from '../../lib/ui/MenuCheckboxItem.svelte';
  import MenuItem from '../../lib/ui/MenuItem.svelte';
  import MenuRadioGroup from '../../lib/ui/MenuRadioGroup.svelte';
  import MenuRadioItem from '../../lib/ui/MenuRadioItem.svelte';
  import MenuSeparator from '../../lib/ui/MenuSeparator.svelte';
  import MenuSub from '../../lib/ui/MenuSub.svelte';

  const { Story } = defineMeta({
    title: 'UI/Menubar',
    component: Menubar,
    parameters: {
      docs: {
        description: {
          component:
            '`@thomasfosterau/components/menubar`: the File · Edit · View row of a desktop-class app. One Tab stop; ← / → between menus, and straight to the neighbour once one is open. Its menus take the same children as `DropdownMenu`.',
        },
      },
    },
  });
</script>

<script lang="ts">
  let showGrid = $state(true);
  let zoom = $state('fit');
</script>

<Story name="Editor" asChild>
  <Menubar label="Editor">
    <MenubarMenu label="File">
      <MenuItem>New plan</MenuItem>
      <MenuItem>Open…</MenuItem>
      <MenuSeparator />
      <MenuSub label="Export">
        <MenuItem>PNG</MenuItem>
        <MenuItem>SVG</MenuItem>
      </MenuSub>
    </MenubarMenu>
    <MenubarMenu label="Edit">
      <MenuItem>Undo</MenuItem>
      <MenuItem disabled>Redo</MenuItem>
    </MenubarMenu>
    <MenubarMenu label="View">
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
</Story>
