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
  import { definedProps, firstLocale } from './calendar-props.ts';
  import { parsePastedDate } from './pasted-date.ts';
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

  let { value = $bindable(), minValue, maxValue, granularity = 'day', ...shared }: Props = $props();

  const context = getComponentsContext();
  const field = $derived(segmentedField(shared, context.locale()));
  const locale = $derived(firstLocale(shared.locales ?? context.locale()) ?? 'en');

  // Segments can't take a pasted date one character at a time, so a whole
  // date pasted into any segment (ISO, or the locale's numeric order) sets
  // the value; anything else is left to the segment.
  const onpaste = (event: ClipboardEvent): void => {
    const own = field.group.attributes['onpaste'];
    if (typeof own === 'function') own(event);
    if (event.defaultPrevented) return;
    if (granularity !== 'day' || shared.disabled === true || shared.readonly === true) return;
    const date = parsePastedDate(event.clipboardData?.getData('text') ?? '', locale);
    if (date === undefined) return;
    event.preventDefault();
    setValue(date);
  };

  /** The last complete date, which a half-typed one reverts to when focus leaves. */
  let committed: DateValue | undefined;
  const setValue = (next: DateValue | undefined): void => {
    if (value !== undefined) committed = value;
    value = next;
  };

  // Leaving with some segments typed but not all would otherwise leave the
  // field showing a half date and holding none: put the last date back.
  // Every segment emptied is a deliberate clear, and stays clear.
  const onfocusout = (event: FocusEvent): void => {
    const own = field.group.attributes['onfocusout'];
    if (typeof own === 'function') own(event);
    const root = event.currentTarget;
    if (!(root instanceof HTMLElement) || root.contains(event.relatedTarget as Node | null)) return;
    if (value !== undefined || committed === undefined) return;
    const segments = [
      ...root.querySelectorAll('[role="spinbutton"]:not([data-segment="dayPeriod"])'),
    ];
    // bits-ui marks an empty segment with this valuetext, whatever the locale.
    if (segments.some((segment) => segment.getAttribute('aria-valuetext') !== 'Empty'))
      value = committed;
  };
  const group = $derived({
    ...field.group,
    attributes: { ...field.group.attributes, onpaste, onfocusout },
  });
</script>

<DateField.Root
  bind:value={() => value as DateValue, setValue}
  {...field.root}
  {...definedProps({ minValue, maxValue })}
  {granularity}
>
  <SegmentGroup parts={DateField} {group} />
</DateField.Root>
