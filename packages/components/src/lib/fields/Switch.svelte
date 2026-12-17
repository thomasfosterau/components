<!-- @component
A switch for an on/off setting that takes effect immediately, rather than a checkbox submitted with a form.
-->
<!--
  Switch — an on/off setting that takes effect immediately, rather
  than a checkbox whose value is submitted with a form.

  ARIA contract: a native `<input type="checkbox">` carrying `role="switch"`,
  so the platform supplies the keyboard (Space) and the checked state while
  the role tells assistive technology to announce "on"/"off" rather than
  "ticked". The visible `label` is inside the `<label>` and so IS the
  accessible name; `description` is deliberately outside it and reached
  through `aria-describedby`, because a paragraph of explanation inside the
  label would be read as part of the name every time focus lands.

  While `onCheckedRequest` is in flight the switch is `aria-busy`. For a button that
  stays pressed rather than a setting, see `ToggleButton`.

  Why the control is NOT `bind:checked`: the browser flips a checkbox the
  instant it is clicked, but `onCheckedRequest` may refuse the change — the
  registration failed, the reader denied a permission, the server said no.
  So the switch reports an INTENTION, and whatever `onCheckedRequest` resolves to is
  written back onto the control. Without that write-back a refused change
  leaves the switch showing a state that is not true until the next reload.
  A thrown `onCheckedRequest` is treated as a refusal for the same reason, and left
  for the caller to report — a switch is not the place to render an error.
-->
<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import { toggleSize, type FieldSize } from './field-types.ts';

  interface Props extends Omit<HTMLInputAttributes, 'type' | 'checked' | 'size' | 'onchange'> {
    /** Whether the switch is on. Bindable. */
    checked?: boolean | undefined;
    /** Text beside the switch; becomes its accessible name. */
    label: string;
    /** Explanation under the switch, reached through `aria-describedby`. */
    description?: string | undefined;
    /**
     * Apply the change. Whatever it resolves to is what the switch ends up
     * showing, so returning `false` from a request for `true` rejects it.
     * Omitted, the switch is uncontrolled and simply follows the click.
     */
    onCheckedRequest?: ((next: boolean) => Promise<boolean> | boolean) | undefined;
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
    /**
     * Focusable and announced, but a click or Space changes nothing.
     * @defaultValue `false`
     */
    readOnly?: boolean | undefined;
    /**
     * Submitted under `name` while the switch is off. Omitted, an off switch
     * submits nothing, as a native checkbox does.
     */
    uncheckedValue?: string | undefined;
  }

  let {
    checked = $bindable(false),
    label,
    description,
    onCheckedRequest,
    size = 'md',
    invalid = false,
    describedBy = '',
    labelId: _labelId,
    disabled = false,
    readOnly = false,
    uncheckedValue,
    required,
    name,
    class: className,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const descriptionId = `${uid}-description`;

  let pending = $state(false);

  const described = $derived(
    [description === undefined ? '' : descriptionId, describedBy]
      .filter((part) => part !== '')
      .join(' '),
  );

  const settle = async (control: HTMLInputElement): Promise<void> => {
    const next = control.checked;
    if (onCheckedRequest === undefined) {
      checked = next;
      return;
    }
    if (pending) {
      control.checked = checked;
      return;
    }
    pending = true;
    try {
      checked = await onCheckedRequest(next);
    } catch {
      // A failed change is a refused change: leave `checked` where it was and
      // let the caller surface the reason. Swallowing it here is what keeps
      // the switch honest rather than optimistic.
    } finally {
      pending = false;
      control.checked = checked;
    }
  };
</script>

<div class={['flex flex-col gap-1', className]}>
  <label class="label cursor-pointer justify-start gap-3">
    <input
      {...rest}
      type="checkbox"
      role="switch"
      {checked}
      disabled={disabled || pending}
      {name}
      {required}
      aria-required={required ? 'true' : undefined}
      aria-readonly={readOnly ? 'true' : undefined}
      aria-busy={pending ? 'true' : undefined}
      aria-invalid={invalid ? 'true' : undefined}
      aria-describedby={described === '' ? undefined : described}
      onclick={(event) => {
        if (readOnly) event.preventDefault();
        rest.onclick?.(event);
      }}
      onchange={(event) => {
        void settle(event.currentTarget);
      }}
      class={['toggle', toggleSize[size], invalid && 'toggle-error']}
    />
    <span>{label}</span>
  </label>
  {#if uncheckedValue !== undefined && name !== undefined && !checked && !disabled}
    <input type="hidden" {name} value={uncheckedValue} />
  {/if}
  {#if description !== undefined}
    <p id={descriptionId} class="fieldset-label">{description}</p>
  {/if}
</div>
