<script module lang="ts">
  import { ChevronDown, LogOut, Settings, User } from '@lucide/svelte';
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import Button from '../../lib/ui/Button.svelte';
  import DropdownMenu from '../../lib/ui/DropdownMenu.svelte';
  import MenuCheckboxItem from '../../lib/ui/MenuCheckboxItem.svelte';
  import MenuGroup from '../../lib/ui/MenuGroup.svelte';
  import MenuItem from '../../lib/ui/MenuItem.svelte';
  import MenuRadioGroup from '../../lib/ui/MenuRadioGroup.svelte';
  import MenuRadioItem from '../../lib/ui/MenuRadioItem.svelte';
  import MenuSeparator from '../../lib/ui/MenuSeparator.svelte';
  import MenuSub from '../../lib/ui/MenuSub.svelte';

  const { Story } = defineMeta({
    title: 'UI/DropdownMenu',
    component: DropdownMenu,
    parameters: {
      docs: {
        description: {
          component:
            'An application menu on bits-ui: `aria-haspopup`, arrow-key roving focus, typeahead, Escape, focus return. It takes the same `MenuItem` / `MenuSeparator` children as `Menu`, and is the only one of the menu components that loads bits-ui’s dropdown runtime.',
        },
      },
    },
  });
</script>

<Story name="Account menu" tags={['vrt']} parameters={{ vrt: { press: 'Ada Lovelace' } }} asChild>
  <div class="flex justify-end p-10">
    <DropdownMenu label="Account">
      {#snippet trigger({ props })}
        <Button {...props} variant="ghost">
          Ada Lovelace
          <ChevronDown class="size-4" aria-hidden="true" />
        </Button>
      {/snippet}
      <MenuItem href="/account">
        {#snippet icon()}<User class="size-5" />{/snippet}
        Your profile
      </MenuItem>
      <MenuItem href="/settings">
        {#snippet icon()}<Settings class="size-5" />{/snippet}
        Settings
      </MenuItem>
      <MenuSeparator />
      <MenuItem onSelect={() => undefined}>
        {#snippet icon()}<LogOut class="size-5" />{/snippet}
        Sign out
      </MenuItem>
    </DropdownMenu>
  </div>
</Story>

<Story name="Choices and a submenu" asChild>
  <div class="flex justify-end p-10">
    <DropdownMenu label="View">
      {#snippet trigger({ props })}
        <Button {...props} variant="ghost">
          View
          <ChevronDown class="size-4" aria-hidden="true" />
        </Button>
      {/snippet}
      <MenuCheckboxItem checked>Show archived</MenuCheckboxItem>
      <MenuSeparator />
      <MenuRadioGroup label="Density" value="comfortable">
        <MenuRadioItem value="comfortable">Comfortable</MenuRadioItem>
        <MenuRadioItem value="compact">Compact</MenuRadioItem>
      </MenuRadioGroup>
      <MenuSeparator />
      <MenuSub label="Group by">
        <MenuItem onSelect={() => undefined}>Bed</MenuItem>
        <MenuItem onSelect={() => undefined}>Family</MenuItem>
      </MenuSub>
    </DropdownMenu>
  </div>
</Story>

<!--
  Groups with headings, shortcut hints (announced through
  `aria-keyshortcuts`, hidden from the item's name) and a destructive item,
  whose verb still says what it does.
-->
<Story name="Groups, shortcuts and a destructive item" asChild>
  <div class="p-10">
    <DropdownMenu label="Garden">
      {#snippet trigger({ props })}
        <Button {...props} variant="outline">Garden actions</Button>
      {/snippet}
      <MenuGroup label="Edit">
        <MenuItem hotkey="$mod+d">Duplicate</MenuItem>
        <MenuItem hotkey="$mod+shift+e">Export…</MenuItem>
        <MenuItem hotkey={['g', 'b']}>Go to beds</MenuItem>
      </MenuGroup>
      <MenuSeparator />
      <MenuGroup label="Danger zone" showLabel={false}>
        <MenuItem tone="error">Delete garden…</MenuItem>
      </MenuGroup>
    </DropdownMenu>
  </div>
</Story>

<!-- A search box above the items: typing hides the ones that don't match, and ↓ moves into the rest. -->
<Story name="Filterable" asChild>
  <div class="flex justify-start p-10">
    <DropdownMenu label="Move to" align="start" filterable>
      {#snippet trigger({ props })}
        <Button {...props}>Move to <ChevronDown class="size-4" aria-hidden="true" /></Button>
      {/snippet}
      <MenuGroup label="Beds">
        <MenuItem>North bed</MenuItem>
        <MenuItem>South bed</MenuItem>
        <MenuItem>Raised bed</MenuItem>
      </MenuGroup>
      <MenuSeparator />
      <MenuGroup label="Pots">
        <MenuItem>Herb pot</MenuItem>
        <MenuItem>Lemon tree pot</MenuItem>
      </MenuGroup>
    </DropdownMenu>
  </div>
</Story>

<!-- Opens when a mouse rests on the trigger; a click pins it open. -->
<Story name="Opens on hover" asChild>
  <div class="flex justify-start p-10">
    <DropdownMenu label="View" align="start" openOnHover>
      {#snippet trigger({ props })}
        <Button {...props} variant="ghost">
          View <ChevronDown class="size-4" aria-hidden="true" />
        </Button>
      {/snippet}
      <MenuItem>List</MenuItem>
      <MenuItem>Grid</MenuItem>
      <MenuItem>Plan</MenuItem>
    </DropdownMenu>
  </div>
</Story>
