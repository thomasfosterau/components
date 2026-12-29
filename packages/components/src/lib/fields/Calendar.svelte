<!-- @component
An inline, always-visible month grid for picking a date, on bits-ui's `Calendar`.
-->
<!--
  Calendar — a month (or several side by side) to choose one date from,
  inline rather than in a popover: a booking sidebar, a "sown on" planner, an
  availability view. The popover pickers compose it. `DateInput` (the native
  control) stays the default for a single date on a form; this is for when
  the reader benefits from seeing the month.

  The value is Effect's `DateTime` (midnight UTC, or a zoned value's own
  calendar day), a `Date` (its local day), an ISO string (`'2026-10-23'`)
  or bits-ui's `DateValue`, and a change comes back in the kind passed in.
  `valueType` names the kind for a value that starts empty.

  ARIA contract (APG date-picker grid), from bits-ui: a `role="application"`
  wrapper named by `calendarLabel` and the visible month, one `role="grid"`
  per month, `gridcell`s with `aria-selected` / `aria-disabled`, a roving
  tabindex, and the keys — arrows by day and week, Home / End to the week's
  ends, Page Up / Page Down by month, Enter / Space to select. This file
  adds the labelled previous / next buttons (`previousLabel` / `nextLabel`),
  each grid's name ("October 2026"), a struck-through
  unavailable day, and the `FieldControl` wiring: inside a `FormField` the
  root is `aria-labelledby` the label (`labelId`) and `aria-describedby` the
  hint and errors. `invalid` draws the error border; the `application` role
  does not take `aria-invalid`, so the error text reaches it through
  `describedBy`.
-->
<script lang="ts" generics="T extends DateInput">
  import type { DateValue } from '@internationalized/date';
  import { Calendar } from 'bits-ui';
  import { getComponentsContext } from '../context.svelte.ts';
  import CalendarMonths from './CalendarMonths.svelte';
  import { calendarRoot, type CalendarBaseProps } from './calendar-props.ts';
  import { createDateBridge, originOf, type DateInput } from './date-value.ts';

  interface Props extends CalendarBaseProps<T> {
    /** The selected date; `undefined` when none. Bindable, in the kind passed in. */
    value?: T | undefined;
  }

  let {
    value = $bindable(),
    month = $bindable(),
    valueType = 'datetime',
    ...props
  }: Props = $props();

  const context = getComponentsContext();
  // Kind and zone as primitives, so a new value of the same kind (each arrow
  // key moves the month) keeps `origin`, and the props built from it, stable.
  const kind = $derived(originOf(value ?? month, valueType).kind);
  const timeZone = $derived(originOf(value ?? month, valueType).timeZone);
  const origin = $derived({ kind, timeZone });
  const shared = $derived(calendarRoot(props, context.locale(), origin));
  const valueBridge = createDateBridge<T>();
  const monthBridge = createDateBridge<T>();
</script>

<Calendar.Root
  {...shared.root}
  type="single"
  bind:placeholder={
    // Unset, bits-ui picks the value's month or today's. bits-ui declares
    // `placeholder` and `value` without `| undefined` but reads an unset one
    // as `undefined` at runtime; the bindings pass it through.
    () => monthBridge.read(month, false) as DateValue,
    (next: DateValue) => {
      month = monthBridge.write(next, origin);
    }
  }
  bind:value={
    () => valueBridge.read(value, false) as DateValue,
    (next: DateValue | undefined) => {
      value = valueBridge.write(next, origin);
    }
  }
>
  {#snippet children({ months, weekdays })}
    <CalendarMonths parts={Calendar} {...shared.months} {months} {weekdays} />
  {/snippet}
</Calendar.Root>
