<!-- Dialogs met from every direction: opened by a menu item, holding a bits-ui listbox and a native form, under toasts, and removed while open. -->
<script lang="ts">
  import Dialog from '../../../src/lib/feedback/Dialog.svelte';
  import type { CloseRequest } from '../../../src/lib/feedback/dismissal.ts';
  import Toaster from '../../../src/lib/feedback/Toaster.svelte';
  import FormField from '../../../src/lib/fields/FormField.svelte';
  import MultiSelect from '../../../src/lib/fields/MultiSelect.svelte';
  import DropdownMenu from '../../../src/lib/ui/DropdownMenu.svelte';
  import MenuItem from '../../../src/lib/ui/MenuItem.svelte';
  import ToasterPusher from './ToasterPusher.svelte';

  interface Props {
    onCloseRequest?: CloseRequest | undefined;
    onAction?: ((signal: AbortSignal) => void) | undefined;
  }

  let { onCloseRequest, onAction }: Props = $props();

  let open = $state(false);
  let rendered = $state(true);
  let values = $state<string[]>([]);
</script>

<p data-testid="state">{open ? 'open' : 'closed'}</p>
<Toaster actionDurationMs={0}>
  <ToasterPusher durationMs={0} {onAction} />
</Toaster>
<button type="button" onclick={() => (open = true)}>Open</button>
<DropdownMenu label="More">
  {#snippet trigger({ props })}
    <button {...props} type="button">More</button>
  {/snippet}
  <MenuItem onSelect={() => (open = true)}>Move plant</MenuItem>
</DropdownMenu>

{#if rendered}
  <Dialog bind:open title="Move plant" {onCloseRequest}>
    <FormField label="Season">
      {#snippet children(control)}
        <MultiSelect {...control} bind:values options={['Spring', 'Autumn']} />
      {/snippet}
    </FormField>
    <form method="dialog"><button type="submit">Done</button></form>
    <button type="button" onclick={() => (rendered = false)}>Remove</button>
  </Dialog>
{/if}
