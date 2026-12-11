<!-- A section of separate fields, with a nested fieldset, under one `Fieldset`. -->
<script lang="ts">
  import Fieldset from '../../../src/lib/fields/Fieldset.svelte';
  import FormField from '../../../src/lib/fields/FormField.svelte';

  let { disabled = false }: { disabled?: boolean } = $props();
</script>

<form>
  <Fieldset legend="Billing details" {disabled}>
    {#snippet children()}
      <FormField label="Company">
        {#snippet children(control)}
          <input {...control} name="company" value="Acme" class="input" />
        {/snippet}
      </FormField>
      <Fieldset legend="Delivery">
        {#snippet children()}
          <label><input type="checkbox" name="express" checked /> Express</label>
        {/snippet}
      </Fieldset>
    {/snippet}
  </Fieldset>
</form>
