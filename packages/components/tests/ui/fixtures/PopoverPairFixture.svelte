<!-- Two unrelated popovers; `sticky` makes the first refuse to close. -->
<script lang="ts">
  import Popover from '../../../src/lib/ui/Popover.svelte';

  let { sticky = false }: { sticky?: boolean } = $props();

  let first = $state(false);
</script>

<Popover title="First" bind:open={() => first, (next) => (first = next || sticky)}>
  {#snippet trigger({ props })}
    <button {...props} type="button">First</button>
  {/snippet}
  <button type="button">One</button>
</Popover>
<Popover title="Second">
  {#snippet trigger({ props })}
    <button {...props} type="button">Second</button>
  {/snippet}
  <button type="button">Two</button>
</Popover>
