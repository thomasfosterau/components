<!--
  DateSegmentField: `DateField`'s segments on bits-ui, in bits-ui's own
  `DateValue` and with no conversion. `DateField` wraps it to take Effect's
  `DateTime`, a `Date` or an ISO string; `GridCellEditor` uses it directly,
  so the root barrel's `DataGrid` never reaches `effect`.
-->
<script lang="ts">
  import type { DateValue } from '@internationalized/date';
  import { DateField } from 'bits-ui';
  import { getComponentsContext } from '../context.svelte.ts';
  import { definedProps } from './calendar-props.ts';
  import SegmentGroup from './SegmentGroup.svelte';
  import { segmentedField, type SegmentedFieldProps } from './segmented-field.ts';

  interface Props extends SegmentedFieldProps {
    /** The date; `undefined` while empty or incomplete. Bindable. */
    value?: DateValue | undefined;
    /** Earliest valid date. */
    minValue?: DateValue | undefined;
    /** Latest valid date. */
    maxValue?: DateValue | undefined;
    /**
     * The smallest segment shown.
     * @defaultValue `'day'`
     */
    granularity?: 'day' | 'hour' | 'minute' | 'second' | undefined;
  }

  let {
    value = $bindable(),
    minValue,
    maxValue,
    granularity = 'day',
    ...shared
  }: Props = $props();

  const context = getComponentsContext();
  const field = $derived(segmentedField(shared, context.locale()));
</script>

<DateField.Root
  bind:value={() => value as DateValue, (next) => (value = next)}
  {...field.root}
  {...definedProps({ minValue, maxValue })}
  {granularity}
>
  <SegmentGroup parts={DateField} group={field.group} />
</DateField.Root>
