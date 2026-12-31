<!-- A Calendar bound to a value of any kind, printing what comes back and what a day callback received. -->
<script lang="ts">
  import * as DateTime from 'effect/DateTime';
  import * as Predicate from 'effect/Predicate';
  import Calendar from '../../../src/lib/fields/Calendar.svelte';
  import type { DateInput, DateKind } from '../../../src/lib/fields/date-value.ts';

  interface Props {
    initial?: DateInput | undefined;
    month?: DateInput | undefined;
    valueType?: DateKind | undefined;
    /** Called with the kind each day callback received. */
    onDay?: ((kind: string) => void) | undefined;
  }

  let { initial, month: firstMonth, valueType, onDay }: Props = $props();

  // svelte-ignore state_referenced_locally
  let value = $state<DateInput | undefined>(initial);
  // svelte-ignore state_referenced_locally
  let month = $state<DateInput | undefined>(firstMonth);

  const describe = (input: DateInput | undefined): string => {
    if (input === undefined) return '';
    if (DateTime.isDateTime(input)) {
      return DateTime.isZoned(input)
        ? `DateTime ${DateTime.formatIsoZoned(input)}`
        : `DateTime ${DateTime.formatIso(input)}`;
    }
    if (input instanceof Date)
      return `Date ${input.getFullYear()}-${input.getMonth() + 1}-${input.getDate()} ${input.getHours()}h`;
    if (Predicate.isString(input)) return `string ${input}`;
    return `DateValue ${input.toString()}`;
  };

  const isDateUnavailable = (date: DateInput): boolean => {
    onDay?.(describe(date).split(' ')[0] ?? '');
    return false;
  };
</script>

<Calendar
  calendarLabel="Sown on"
  locales="en-AU"
  bind:value
  bind:month
  {valueType}
  {isDateUnavailable}
/>
<p data-testid="bound">{describe(value)}</p>
