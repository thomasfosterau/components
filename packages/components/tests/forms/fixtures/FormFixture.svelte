<script lang="ts">
  import Form from '../../../src/lib/forms/Form.svelte';

  interface Props {
    invalid: readonly string[];
    focusInvalid?: boolean | undefined;
  }

  let { invalid, focusInvalid = true }: Props = $props();

  let submitted = $state(false);
  const isInvalid = (name: string): 'true' | undefined =>
    submitted && invalid.includes(name) ? 'true' : undefined;
</script>

<Form
  id="plan"
  aria-label="Plan"
  {focusInvalid}
  onsubmit={(event) => {
    event.preventDefault();
    submitted = true;
  }}
>
  <label>Locked <input name="locked" disabled aria-invalid={isInvalid('locked')} /></label>
  <div role="radiogroup" aria-label="Size" aria-invalid={isInvalid('size')}>
    <label><input type="radio" name="size" value="s" /> Small</label>
    <label><input type="radio" name="size" value="l" checked /> Large</label>
  </div>
  <!-- Some apps mark each radio rather than the group; the focus rule still finds the checked one. -->
  <!-- svelte-ignore a11y_role_supports_aria_props_implicit -->
  <label><input type="radio" name="tone" value="a" aria-invalid={isInvalid('tone')} /> Warm</label>
  <label><input type="radio" name="tone" value="b" checked /> Cool</label>
  <label>Name <input name="name" value="Fern" aria-invalid={isInvalid('name')} /></label>
  <button type="submit">Save</button>
</Form>
<label>
  Notes <textarea name="notes" form="plan" aria-invalid={isInvalid('notes')}></textarea>
</label>
