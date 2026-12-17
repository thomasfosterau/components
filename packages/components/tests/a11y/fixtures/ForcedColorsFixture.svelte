<!-- The components whose focus or selection forced colours used to erase,
     with Tailwind loaded so computed styles can be read. -->
<script lang="ts">
  import './forced-colors.css';
  import { parseDate } from '@internationalized/date';
  import ColorSwatchGroup from '../../../src/lib/fields/ColorSwatchGroup.svelte';
  import DateField from '../../../src/lib/fields/DateField.svelte';
  import FormField from '../../../src/lib/fields/FormField.svelte';
  import RadioGroup from '../../../src/lib/fields/RadioGroup.svelte';
  import Splitter from '../../../src/lib/layout/Splitter.svelte';
</script>

<FormField label="Sown on">
  {#snippet children(control)}
    <DateField {...control} value={parseDate('2026-12-15')} locales="en-AU" />
  {/snippet}
</FormField>
<ColorSwatchGroup
  label="Label colour"
  value="#3a7d44"
  swatches={[
    { value: '#3a7d44', label: 'Moss green' },
    { value: '#c2410c', label: 'Rust' },
  ]}
/>
<RadioGroup
  legend="Plan"
  variant="cards"
  value="free"
  options={[
    { value: 'free', label: 'Free' },
    { value: 'pro', label: 'Pro' },
  ]}
/>
<div style="width: 400px; height: 200px;">
  <Splitter handleLabel="Resize panes" style="height: 100%;">
    {#snippet start()}<p>Start</p>{/snippet}
    {#snippet end()}<p>End</p>{/snippet}
  </Splitter>
</div>
