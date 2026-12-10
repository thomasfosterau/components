<!-- A dialog that opens a second one from inside it; the inner one can refuse to close. -->
<script lang="ts">
  import Dialog from '../../../src/lib/feedback/Dialog.svelte';
  import type { CloseRequest } from '../../../src/lib/feedback/dismissal.ts';
  import Button from '../../../src/lib/ui/Button.svelte';

  interface Props {
    innerRequest?: CloseRequest | undefined;
  }

  let { innerRequest }: Props = $props();
  let outer = $state(false);
  let inner = $state(false);
</script>

<p data-testid="state">{outer ? 'outer' : ''} {inner ? 'inner' : ''}</p>

<Dialog bind:open={outer} title="Outer">
  {#snippet trigger({ props })}
    <Button {...props}>Open outer</Button>
  {/snippet}
  <Dialog bind:open={inner} title="Inner" onCloseRequest={innerRequest}>
    {#snippet trigger({ props })}
      <Button {...props}>Open inner</Button>
    {/snippet}
    <p>Inner body</p>
  </Dialog>
</Dialog>
