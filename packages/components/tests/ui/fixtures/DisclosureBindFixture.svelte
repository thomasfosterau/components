<!-- A Disclosure with `bind:open`, showing the bound value. -->
<script lang="ts">
  import Disclosure from '../../../src/lib/ui/Disclosure.svelte';

  let open = $state(false);
</script>

<Disclosure title="Care notes" bind:open data-testid="disclosure">Water weekly.</Disclosure>
<p data-testid="state">{open ? 'open' : 'closed'}</p>
