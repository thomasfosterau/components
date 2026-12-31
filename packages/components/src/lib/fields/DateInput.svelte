<!-- @component
A native `<input type="date">` (or `datetime-local`) in daisyUI `input` styling, with `FieldControl` wiring.
-->
<!--
  DateInput — the native `<input type="date">` in daisyUI `input` styling.

  `value` holds the ISO calendar date (`YYYY-MM-DD`) the control speaks
  natively, which is also the shape a JSON API's date fields take, so no
  conversion sits between the two. With `type="datetime-local"` it is a local
  date and time with no offset (`YYYY-MM-DDTHH:mm`); which instant that names
  is the caller's to decide.

  Native on purpose, and the reason is worth stating: bits-ui's `DateField`
  is a segmented control with its own locale handling and its own keyboard
  contract, which is the right answer when a design needs a calendar popover
  and the wrong one for a single date on a form — the platform control is
  keyboard-complete, localises itself, and on a phone opens the system date
  picker that people already know.
-->
<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { inputSize, type FieldSize } from './field-types.ts';

  interface Props extends Omit<HTMLInputAttributes, 'type' | 'value' | 'size' | 'min' | 'max'> {
    /**
     * `'datetime-local'` asks for a time of day as well.
     * @defaultValue `'date'`
     */
    type?: 'date' | 'datetime-local' | undefined;
    /**
     * ISO calendar date, `YYYY-MM-DD` (`YYYY-MM-DDTHH:mm` for `datetime-local`); empty when unset.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /** Earliest selectable date, ISO. */
    min?: string | undefined;
    /** Latest selectable date, ISO. */
    max?: string | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /** `FieldControl`: the field is in error — sets `aria-invalid` and the error style. */
    invalid?: boolean | undefined;
    /**
     * `FieldControl`: space-separated ids for `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the visible label's id. Not used — this control is
     * labelable, so the `FormField`'s `<label for>` already names it; taken
     * here so a spread `FieldControl` does not leak it as an attribute.
     */
    labelId?: string | undefined;
  }

  let {
    type = 'date',
    value = $bindable(''),
    min,
    max,
    size = 'md',
    invalid = false,
    describedBy = '',
    labelId: _labelId,
    class: className,
    ...rest
  }: Props = $props();
</script>

<input
  {...rest}
  {type}
  bind:value
  {min}
  {max}
  aria-invalid={invalid ? 'true' : undefined}
  aria-describedby={describedBy === '' ? undefined : describedBy}
  class={['input w-full', inputSize[size], invalid && 'input-error', className]}
/>
