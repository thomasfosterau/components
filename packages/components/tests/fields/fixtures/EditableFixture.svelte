<script lang="ts">
  import Editable from '../../../src/lib/fields/Editable.svelte';

  interface Props {
    onSubmit: (next: string, signal: AbortSignal) => Promise<string>;
    initial?: string | undefined;
    multiline?: boolean | undefined;
  }

  let { onSubmit, initial = 'Back garden', multiline }: Props = $props();
  // svelte-ignore state_referenced_locally
  let value = $state(initial);
</script>

<Editable label="Garden name" bind:value {onSubmit} {multiline} />
<p data-testid="bound">{value}</p>
