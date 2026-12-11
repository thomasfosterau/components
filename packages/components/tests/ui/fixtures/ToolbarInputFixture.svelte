<!-- A toolbar with a find field, a menu trigger and a toggle set, under a reading direction, optionally vertical or disabled. -->
<script lang="ts">
  import type { Direction } from '../../../src/lib/context.svelte.ts';
  import DirectionProvider from '../../../src/lib/ui/DirectionProvider.svelte';
  import DropdownMenu from '../../../src/lib/ui/DropdownMenu.svelte';
  import MenuItem from '../../../src/lib/ui/MenuItem.svelte';
  import Toolbar from '../../../src/lib/ui/Toolbar.svelte';
  import ToolbarButton from '../../../src/lib/ui/ToolbarButton.svelte';
  import ToolbarInput from '../../../src/lib/ui/ToolbarInput.svelte';
  import ToolbarToggleGroup from '../../../src/lib/ui/ToolbarToggleGroup.svelte';

  interface Props {
    dir?: Direction | undefined;
    orientation?: 'horizontal' | 'vertical' | undefined;
    disabled?: boolean | undefined;
  }

  let { dir = 'ltr', orientation, disabled }: Props = $props();
  let find = $state('roses');
  let styles = $state<readonly string[]>([]);
</script>

<DirectionProvider {dir}>
  <Toolbar label="Search" {orientation} {disabled}>
    <ToolbarButton>Back</ToolbarButton>
    <ToolbarInput label="Find" bind:value={find} />
    <DropdownMenu label="Insert">
      {#snippet trigger({ props })}
        <ToolbarButton {...props}>Insert</ToolbarButton>
      {/snippet}
      <MenuItem>Table</MenuItem>
    </DropdownMenu>
    <ToolbarToggleGroup
      type="multiple"
      label="Text style"
      items={[
        { value: 'bold', label: 'Bold' },
        { value: 'italic', label: 'Italic', disabled: true },
      ]}
      bind:value={styles}
    />
  </Toolbar>
</DirectionProvider>
<p data-testid="state">{find}|{styles.join(',')}</p>
