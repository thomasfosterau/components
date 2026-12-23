<!-- A bits-ui dialog holding a `Popover`, which holds a `Tooltip` and a bits-ui `Select`: each layer kind over another. -->
<script lang="ts">
  import Dialog from '../../../src/lib/feedback/Dialog.svelte';
  import FormField from '../../../src/lib/fields/FormField.svelte';
  import MultiSelect from '../../../src/lib/fields/MultiSelect.svelte';
  import Popover from '../../../src/lib/ui/Popover.svelte';
  import Tooltip from '../../../src/lib/ui/Tooltip.svelte';

  let { dialog = false }: { dialog?: boolean } = $props();

  let values = $state<string[]>([]);
</script>

{#snippet filters()}
  <button type="button">Beside</button>
  <Popover title="Filters">
    {#snippet trigger({ props })}
      <button {...props} type="button">Filters</button>
    {/snippet}
    <FormField label="Season">
      {#snippet children(control)}
        <MultiSelect {...control} bind:values options={['Spring', 'Autumn']} />
      {/snippet}
    </FormField>
    <Tooltip text="Removes every filter" openDelay={0}>
      {#snippet children({ props })}
        <button {...props} type="button">Reset</button>
      {/snippet}
    </Tooltip>
  </Popover>
{/snippet}

{#if dialog}
  <Dialog open title="Observations">{@render filters()}</Dialog>
{:else}
  {@render filters()}
{/if}
