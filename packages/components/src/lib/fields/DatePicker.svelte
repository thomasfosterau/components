<!-- @component
A segmented date field with a button that opens a calendar popover, on bits-ui `DatePicker`.
-->
<!--
  DatePicker — `DateField`'s segments plus a calendar button: type the date,
  or open the month and pick it. Selecting a day closes the popover
  (`closeOnDateSelect`) and returns focus to the button.

  Reach for it when the reader benefits from seeing the month (which day
  of the week, what is unavailable); for a plain date on a form the
  native `DateInput` remains the default.

  ARIA contract: the segment group as `DateField` (named by the
  `FormField` label through `labelId`); the trigger and dialog as
  `PickerPopover` — an icon-only button named by `triggerLabel` with
  `aria-haspopup="dialog"` and `aria-expanded`, opening a `role="dialog"`
  named by `calendarLabel`; the grid as `Calendar`. Picking a day closes the
  popover and returns focus to the trigger.
-->
<script lang="ts" generics="T extends DateInput">
  import type { DateValue } from '@internationalized/date';
  import { DatePicker } from 'bits-ui';
  import { getComponentsContext } from '../context.svelte.ts';
  import { definedProps } from './calendar-props.ts';
  import { createDateBridge, originOf, toOptionalDateValue, type DateInput } from './date-value.ts';
  import PickerPopover from './PickerPopover.svelte';
  import SegmentGroup from './SegmentGroup.svelte';
  import { pickerField, type PickerProps, type SegmentedFieldProps } from './segmented-field.ts';

  interface Props extends SegmentedFieldProps, PickerProps<T> {
    /**
     * The date; `undefined` while empty or incomplete. Bindable, and given
     * back in the kind passed in: Effect's `DateTime`, a `Date`, an ISO string
     * or a `DateValue`.
     */
    value?: T | undefined;
    /** Earliest valid date. */
    minValue?: DateInput | undefined;
    /** Latest valid date. */
    maxValue?: DateInput | undefined;
    /**
     * The smallest segment shown.
     * @defaultValue `'day'`
     */
    granularity?: 'day' | 'hour' | 'minute' | 'second' | undefined;
    /**
     * Close the popover when a day is picked.
     * @defaultValue `true`
     */
    closeOnDateSelect?: boolean | undefined;
  }

  let {
    value = $bindable(),
    open = $bindable(false),
    valueType = 'datetime',
    minValue,
    maxValue,
    granularity = 'day',
    closeOnDateSelect = true,
    ...shared
  }: Props = $props();

  const context = getComponentsContext();
  // Kind and zone as primitives, so a new value of the same kind (each arrow
  // key moves the month) keeps `origin`, and the props built from it, stable.
  const kind = $derived(originOf(value, valueType).kind);
  const timeZone = $derived(originOf(value, valueType).timeZone);
  const origin = $derived({ kind, timeZone });
  const picker = $derived(pickerField(shared, context.locale(), origin));
  const withTime = $derived(granularity !== 'day');
  const bridge = createDateBridge<T>();
</script>

<DatePicker.Root
  bind:value={
    () => bridge.read(value, withTime) as DateValue,
    (next: DateValue | undefined) => (value = bridge.write(next, origin))
  }
  bind:open
  {...picker.root}
  {...definedProps({
    minValue: toOptionalDateValue(minValue, withTime),
    maxValue: toOptionalDateValue(maxValue, withTime),
  })}
  {granularity}
  {closeOnDateSelect}
>
  <SegmentGroup parts={DatePicker} group={picker.group}>
    {#snippet trailing()}
      <PickerPopover
        parts={DatePicker}
        triggerLabel={picker.triggerLabel}
        calendarLabel={picker.calendarLabel}
        months={picker.months}
        disabled={picker.group.disabled}
      />
    {/snippet}
  </SegmentGroup>
</DatePicker.Root>
