<!-- A horizontal RadioGroup under an RTL DirectionProvider. -->
<script lang="ts">
  import RadioGroup from '../../../src/lib/fields/RadioGroup.svelte';
  import DirectionProvider from '../../../src/lib/ui/DirectionProvider.svelte';
</script>

<DirectionProvider dir="rtl">
  <RadioGroup legend="Sort by" options={['Newest', 'Oldest']} orientation="horizontal" />
</DirectionProvider>
