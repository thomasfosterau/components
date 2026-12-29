<!-- @component
An inline, always-visible month grid for picking a start–end date range, on bits-ui's `RangeCalendar`.
-->
<!--
  RangeCalendar — `Calendar`'s range sibling: the first chosen day starts
  the range, the second ends it, and the days between are drawn as one band.
  `minDays` / `maxDays` bound the length; `excludeDisabled` decides whether a
  range may run across disabled days. It shares everything else — props,
  header, grids, day styling — with `Calendar` (`calendar-props.ts`,
  `CalendarMonths.svelte`), so the ARIA contract is the same: see
  `Calendar`'s header. bits-ui adds `data-range-start` / `-middle` / `-end`
  to the days, which is all the band styling reads.

  Until the end is chosen, the days from the start to the hovered or
  focused day show as a lighter band (`data-highlighted`), across every
  month shown, while `value` keeps only the start. Escape then clears the
  start, and goes no further (an enclosing dialog stays open); pressing the
  start again picks that one day.

  The value is `{ start, end }` of `DateValue`s, either side `undefined`
  while the reader is still choosing.
-->
<script lang="ts" generics="T extends DateInput">
  import type { DateValue } from '@internationalized/date';
  import { RangeCalendar } from 'bits-ui';
  import { getComponentsContext } from '../context.svelte.ts';
  import CalendarMonths from './CalendarMonths.svelte';
  import { calendarRoot, definedProps, type CalendarBaseProps } from './calendar-props.ts';
  import { createDateBridge, originOf, type DateInput } from './date-value.ts';

  interface Props extends CalendarBaseProps<T> {
    /** `{ start, end }`; either side `undefined` while choosing. Bindable, in the kind passed in. */
    value?: { start: T | undefined; end: T | undefined } | undefined;
    /** Shortest allowed range, in days. */
    minDays?: number | undefined;
    /** Longest allowed range, in days. */
    maxDays?: number | undefined;
    /**
     * Refuse a range that would span a disabled day.
     * @defaultValue `false`
     */
    excludeDisabled?: boolean | undefined;
  }

  let {
    value = $bindable(),
    month = $bindable(),
    valueType = 'datetime',
    minDays,
    maxDays,
    excludeDisabled = false,
    ...props
  }: Props = $props();

  const context = getComponentsContext();
  // Kind and zone as primitives, so a new value of the same kind (each arrow
  // key moves the month) keeps `origin`, and the props built from it, stable.
  const kind = $derived(originOf(value?.start ?? value?.end ?? month, valueType).kind);
  const timeZone = $derived(originOf(value?.start ?? value?.end ?? month, valueType).timeZone);
  const origin = $derived({ kind, timeZone });
  const shared = $derived(calendarRoot(props, context.locale(), origin));
  const lengths = $derived(definedProps({ minDays, maxDays }));
  const startBridge = createDateBridge<T>();
  const endBridge = createDateBridge<T>();
  const monthBridge = createDateBridge<T>();

  const clearStart = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || value?.start === undefined || value.end !== undefined) return;
    event.preventDefault();
    event.stopPropagation();
    value = { start: undefined, end: undefined };
  };
</script>

<RangeCalendar.Root
  {...shared.root}
  {...lengths}
  {excludeDisabled}
  onkeydown={clearStart}
  bind:placeholder={
    // Unset, bits-ui picks the value's month or today's.
    () => monthBridge.read(month, false) as DateValue,
    (next: DateValue) => {
      month = monthBridge.write(next, origin);
    }
  }
  bind:value={
    () => ({
      start: startBridge.read(value?.start, false),
      end: endBridge.read(value?.end, false),
    }),
    (next) => {
      value = {
        start: startBridge.write(next.start, origin),
        end: endBridge.write(next.end, origin),
      };
    }
  }
>
  {#snippet children({ months, weekdays })}
    <CalendarMonths parts={RangeCalendar} {...shared.months} {months} {weekdays} />
  {/snippet}
</RangeCalendar.Root>
