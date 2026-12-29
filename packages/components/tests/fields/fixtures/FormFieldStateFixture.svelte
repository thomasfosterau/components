<!-- A FormField whose interaction state the test reads, with a popup the input owns. -->
<script lang="ts">
  import FormField from '../../../src/lib/fields/FormField.svelte';
  import TextInput from '../../../src/lib/fields/TextInput.svelte';

  interface Props {
    errors?: readonly string[] | undefined;
    showErrors?: 'always' | 'touched' | undefined;
  }

  let { errors, showErrors }: Props = $props();
  let touched = $state(false);
</script>

<FormField label="Common name" {errors} {showErrors} bind:touched data-testid="field">
  {#snippet children(control)}
    <TextInput {...control} aria-controls="suggestions" />
  {/snippet}
</FormField>
<ul id="suggestions">
  <li><button type="button">Dog rose</button></li>
</ul>
<button type="button">Elsewhere</button>
<button type="button" onclick={() => (touched = true)}>Submit</button>
