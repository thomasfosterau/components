<!--
  PresetPicker — which saved mapping the import uses, if any;
  nothing while there are none to choose from. Internal to
  `ImportMapper`.
-->
<script lang="ts">
  import { FormField, Select } from '@thomasfosterau/components';
  import type { ImportPreset } from './presets.ts';

  interface Props {
    presets: readonly ImportPreset[];
    /** The name of the one in use. */
    value: string | undefined;
    onChoose: (name: string | undefined) => void;
    label: string;
    noneLabel: string;
    hint: string | undefined;
  }

  let { presets, value, onChoose, label, noneLabel, hint }: Props = $props();

  const options = $derived([
    { value: '-1', label: noneLabel },
    ...presets.map(({ name }, index) => ({ value: String(index), label: name })),
  ]);
</script>

{#if presets.length > 0}
  <FormField {label} {hint}>
    {#snippet children(control)}
      <Select
        {...control}
        {options}
        value={String(presets.findIndex(({ name }) => name === value))}
        onchange={(event) => onChoose(presets[Number(event.currentTarget.value)]?.name)}
      />
    {/snippet}
  </FormField>
{/if}
