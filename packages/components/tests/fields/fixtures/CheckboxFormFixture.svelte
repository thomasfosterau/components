<script lang="ts">
  import Checkbox from '../../../src/lib/fields/Checkbox.svelte';

  let form: HTMLFormElement | undefined = $state();
  let posted = $state('');
</script>

<form
  bind:this={form}
  onsubmit={(event) => {
    event.preventDefault();
    if (form !== undefined) posted = new FormData(form).getAll('published').join(',');
  }}
>
  <Checkbox label="Formally published" name="published" value="yes" uncheckedValue="no" />
  <button type="submit">Save</button>
</form>
<output data-testid="posted">{posted}</output>
