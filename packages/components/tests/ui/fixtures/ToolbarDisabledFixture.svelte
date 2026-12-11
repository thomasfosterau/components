<!-- A toolbar with a disabled button that stays focusable, one that doesn't, and a click counter. -->
<script lang="ts">
  import Toolbar from '../../../src/lib/ui/Toolbar.svelte';
  import ToolbarButton from '../../../src/lib/ui/ToolbarButton.svelte';

  let clicks = $state(0);
</script>

<Toolbar label="Editing">
  <ToolbarButton>Undo</ToolbarButton>
  <ToolbarButton disabled onclick={() => (clicks += 1)}>Redo</ToolbarButton>
  <ToolbarButton disabled focusableWhenDisabled={false}>Paste</ToolbarButton>
  <ToolbarButton>Cut</ToolbarButton>
</Toolbar>
<p data-testid="clicks">{clicks}</p>
