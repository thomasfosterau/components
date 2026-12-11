<script lang="ts">
  import Popover from '../../../src/lib/ui/Popover.svelte';

  interface Props {
    title?: string | undefined;
    triggerLabel: string;
    closeLabel?: string | undefined;
    modal?: boolean | 'trap-focus' | undefined;
    openOnHover?: boolean | undefined;
    openDelay?: number | undefined;
  }

  let { title, triggerLabel, closeLabel, modal, openOnHover, openDelay }: Props = $props();
</script>

<Popover {title} {closeLabel} {modal} {openOnHover} {openDelay}>
  {#snippet trigger({ props })}
    <button {...props} type="button">{triggerLabel}</button>
  {/snippet}
  <p>Body of the panel.</p>
  <button type="button">Apply</button>
</Popover>
<button type="button">Outside</button>
