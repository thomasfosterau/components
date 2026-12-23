<script lang="ts">
  import { setComponentsContext } from '../../../src/lib/context.svelte.ts';
  import Link from '../../../src/lib/ui/Link.svelte';
  import Popover from '../../../src/lib/ui/Popover.svelte';
  import PopoutWindow from '../../../src/lib/ui/PopoutWindow.svelte';
  import type { PopoutMode } from '../../../src/lib/ui/popout.ts';

  interface Props {
    mode?: PopoutMode;
  }

  let { mode = 'pip' }: Props = $props();
  let count = $state(0);
  let popped = $state(false);
  setComponentsContext({ href: (path) => `/app${path}` });
</script>

<PopoutWindow title="Timer" {mode} bind:popped>
  <button type="button" onclick={() => (count += 1)}>Count ({count})</button>
  <Link href="/beds">Beds</Link>
  <Popover title="Help">
    {#snippet trigger({ props })}
      <button type="button" {...props}>Help</button>
    {/snippet}
    <p>Help text</p>
  </Popover>
</PopoutWindow>
<span data-testid="state">{popped ? 'out' : 'in'}</span>
