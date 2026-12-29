<!-- @component
Segmented day / month / year entry on bits-ui `DateField`, in the locale's order.
-->
<!--
  DateField — a date typed into segments (day, month, year; optionally hour
  and minute), each a `role="spinbutton"`: digits to type, ↑ / ↓ to step,
  ← / → and auto-advance between segments, Backspace to clear. The order
  and separators follow the locale (en-AU day/month/year, en-US
  month/day/year).

  `DateInput` (the native `<input type="date">`) stays the default for a
  single date on a form. Reach for this when a design needs the same
  control on every browser, or a time as well as a date.

  ARIA contract: see `SegmentGroup` — a `role="group"` named by the
  `FormField` label through `labelId`, `aria-describedby` its hint and
  errors, `aria-invalid` when in error. With `name`, bits-ui posts the ISO
  value (`2026-10-14`) through a hidden input.

  Commit: `value` changes as soon as every segment holds a valid date, and
  is `undefined` while one is empty. Focus leaving with only some segments
  emptied puts the last date back, as a text date field reverts text that
  doesn't parse; emptying every segment is a clear, and stays clear.
-->
<script lang="ts" generics="T extends DateInput">
  import {
    createDateBridge,
    originOf,
    toOptionalDateValue,
    type DateInput,
    type DateKind,
  } from './date-value.ts';
  import DateSegmentField from './DateSegmentField.svelte';
  import type { SegmentedFieldProps } from './segmented-field.ts';

  interface Props extends SegmentedFieldProps {
    /**
     * The date; `undefined` while empty or incomplete. Bindable, and given
     * back in the kind passed in: Effect's `DateTime`, a `Date`, an ISO string
     * or a `DateValue`.
     */
    value?: T | undefined;
    /**
     * The kind `value` takes when it starts empty.
     * @defaultValue `'datetime'`
     */
    valueType?: DateKind | undefined;
    /** Earliest valid date. */
    minValue?: DateInput | undefined;
    /** Latest valid date. */
    maxValue?: DateInput | undefined;
    /**
     * The smallest segment shown.
     * @defaultValue `'day'`
     */
    granularity?: 'day' | 'hour' | 'minute' | 'second' | undefined;
  }

  let {
    value = $bindable(),
    valueType = 'datetime',
    minValue,
    maxValue,
    granularity = 'day',
    ...shared
  }: Props = $props();

  const bridge = createDateBridge<T>();
  const withTime = $derived(granularity !== 'day');
  // Kind and zone as primitives, so a new value of the same kind (each arrow
  // key moves the month) keeps `origin`, and the props built from it, stable.
  const kind = $derived(originOf(value, valueType).kind);
  const timeZone = $derived(originOf(value, valueType).timeZone);
  const origin = $derived({ kind, timeZone });
</script>

<DateSegmentField
  {...shared}
  {granularity}
  minValue={toOptionalDateValue(minValue, withTime)}
  maxValue={toOptionalDateValue(maxValue, withTime)}
  bind:value={() => bridge.read(value, withTime), (next) => (value = bridge.write(next, origin))}
/>
