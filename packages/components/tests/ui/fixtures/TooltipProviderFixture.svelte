<!-- Two tooltips sharing a TooltipProvider with a long open delay. -->
<script lang="ts">
  import Tooltip from '../../../src/lib/ui/Tooltip.svelte';
  import TooltipProvider from '../../../src/lib/ui/TooltipProvider.svelte';
</script>

<TooltipProvider openDelay={3000}>
  <Tooltip text="Cut the selection">
    {#snippet children({ props })}<button type="button" {...props}>Cut</button>{/snippet}
  </Tooltip>
  <Tooltip text="Copy the selection">
    {#snippet children({ props })}<button type="button" {...props}>Copy</button>{/snippet}
  </Tooltip>
</TooltipProvider>
