<script lang="ts">
  import Autocomplete from '../../../src/lib/fields/Autocomplete.svelte';
  import type { AutocompleteMode } from '../../../src/lib/fields/field-types.ts';

  interface Props {
    value?: string | undefined;
    mode?: AutocompleteMode | undefined;
    inline?: boolean | undefined;
    limit?: number | undefined;
    onPick?: ((suggestion: string) => void) | undefined;
    /** Called when the wrapping form submits, with what it would post. */
    onSubmitted?: ((data: FormData) => void) | undefined;
  }

  let { value = $bindable(''), mode, inline, limit, onPick, onSubmitted }: Props = $props();

  const suggestions = ['Rosa canina', 'Rosa rugosa', 'Rubus fruticosus', 'Salvia rosmarinus'];
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    onSubmitted?.(new FormData(event.currentTarget));
  }}
>
  <Autocomplete
    label="Plant"
    name="plant"
    {suggestions}
    {mode}
    {inline}
    {limit}
    {onPick}
    portal={false}
    bind:value
  />
  <button type="submit">Save</button>
</form>
<p data-testid="value">{value}</p>
