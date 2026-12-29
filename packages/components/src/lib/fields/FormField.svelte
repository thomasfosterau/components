<!-- @component
The label, hint and errors frame around one control, handing it the `FieldControl` wiring.
-->
<!--
  FormField — the label + hint + errors frame around one control.

  The control is a snippet that receives a `FieldControl` (`id`, `labelId`,
  `describedBy`, `invalid`, `required`) to spread onto the primitive, so the
  label's `for`, the control's `aria-describedby` and `aria-invalid`, and the
  error region's `role="alert"` all stay wired together from a single `id`.
  Neither side has to know the other's markup, which is what lets a caller
  drop any of the field primitives — or their own `<input>` — into the slot.

  ARIA contract: `<label for>` names the control (so clicking the text focuses
  it). `<label for>` only reaches a labelable element (`input`, `select`,
  `textarea`, `button`, `meter`, `output`, `progress`), so the label also
  carries an id — `labelId` — for a role-based control (a slider thumb, a
  `group` / `radiogroup` root) to point `aria-labelledby` at, and a click on
  the label is forwarded to such a control: it focuses the control itself if
  it is focusable, else its first focusable descendant (a roving group's
  current tab stop). `describedBy` lists the hint's id then the error region's id, in that
  reading order, and is empty when there is neither; `invalid` is true exactly
  when there is at least one error. The required marker is a `*` that is
  `aria-hidden` beside a visually-hidden `requiredLabel`, both inside the
  `<label>`, so the accessible name reads "Scientific name (required)" rather
  than "Scientific name star".

  Interaction state: the root carries `data-focused` while focus is inside,
  `data-touched` once focus has left it, `data-dirty` after the first input
  or change event, `data-filled` while a native control inside holds a value
  (or per `filled`), and `data-invalid` with errors showing, for styling.
  Focus moving into a popup the control owns (an element named by an
  `aria-controls` inside the field, such as a select's listbox) counts as
  still inside, so opening a picker doesn't touch the field.
  `showErrors="touched"` holds the errors back until the field is touched
  or `touched` is set (say, on submit), the usual "don't scold while
  typing" rule. The error region keeps its text node when the same message
  comes back, so a resubmission with the same error doesn't re-announce it.

  Native constraints (`validate`): the browser already knows `required`,
  `type="email"`, `pattern`, `min` / `max`, `minlength`. With `validate`,
  the control's `validationMessage` is shown through the same
  `FieldErrors` once focus leaves the field or a submit finds it invalid,
  and it is the same `invalid` the control turns into `aria-invalid`, so
  the colour, the accessible state and the message never disagree. It
  updates on leaving and on submit, never while typing (so the alert isn't
  re-announced per keystroke), and clears as soon as the value becomes
  valid. App errors win: while `errors` has messages, only they show. A
  submit's `invalid` event is cancelled, so the browser's own bubble
  doesn't appear beside ours, and focus moves to the form's first invalid
  field. Nothing is marked on a pristine field, and no success colour is
  offered: green implies a check the server may still refuse. A `Form`
  turns the browser's checks off by default; give it
  `novalidate={false}` to let them run.

  `help` renders beside the label but outside the `<label>` element: a button
  inside a label is invalid, and would steal the label's click. Pass a
  `ContextualHelp`.

  `errors` is a LIST. A field that fails several rules says so; collapsing
  them to the first message is a decision the call site should make, not one
  this frame makes for it.
-->
<script module lang="ts">
  /** Takes focus from a forwarded label click: in the tab order and not disabled. */
  const focusable = (element: HTMLElement): boolean =>
    element.tabIndex >= 0 && !element.hasAttribute('disabled');

  /** A control with native constraint validation. */
  type Validatable = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

  const validatable = (target: unknown): target is Validatable =>
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement;

  /** Forms whose first invalid control has taken focus in the current validation pass. */
  const focusedForms = new WeakSet<HTMLFormElement>();

  /** Focus the first control a validation pass finds invalid; the rest of the pass leaves focus alone. */
  function focusFirst(control: Validatable): void {
    const form = control.form;
    if (form === null || focusedForms.has(form)) return;
    focusedForms.add(form);
    control.focus();
    // A task, not a microtask: microtasks run between the browser's `invalid` events.
    setTimeout(() => focusedForms.delete(form));
  }
</script>

<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { chain } from '../ui/chain.ts';
  import FieldErrors from './FieldErrors.svelte';
  import type { FieldControl } from './field-types.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The control's `id`. Minted when omitted. */
    id?: string | undefined;
    /** Visible label; becomes the control's accessible name. */
    label: string;
    /** Guidance rendered under the control. */
    hint?: string | undefined;
    /**
     * Validation messages; any at all marks the control invalid.
     * @defaultValue `[]`
     */
    errors?: readonly string[] | undefined;
    /** Marks the control required and reads `requiredLabel` after the label. */
    required?: boolean | undefined;
    /**
     * Read out after the label when `required`.
     * @defaultValue `'(required)'`
     */
    requiredLabel?: string | undefined;
    /** The control; receives the `FieldControl` props to spread. */
    children: Snippet<[FieldControl]>;
    /**
     * Whether focus has left the field since it last received it (or since this was reset). Bindable: set it on submit to show held-back errors.
     * @defaultValue `false`
     */
    touched?: boolean | undefined;
    /**
     * When to show `errors`: `'always'`, or only once the field is `touched`.
     * @defaultValue `'always'`
     */
    showErrors?: 'always' | 'touched' | undefined;
    /** Whether the control holds a value, for `data-filled`. Omitted, it is read from a native control inside. */
    filled?: boolean | undefined;
    /**
     * Show the browser's message for a failed native constraint (`required`, `type`, `pattern`, …) once focus leaves the field or a submit finds it invalid. `errors` take precedence.
     * @defaultValue `false`
     */
    validate?: boolean | undefined;
    /** Beside the label, outside it: a `ContextualHelp`. */
    help?: Snippet<[]> | undefined;
  }

  let {
    id: idProp,
    label,
    hint,
    errors = [],
    required = false,
    requiredLabel = '(required)',
    touched = $bindable(false),
    showErrors = 'always',
    filled: filledProp,
    validate = false,
    children,
    help,
    class: className,
    onfocusin,
    onfocusout,
    oninput,
    onchange,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? uid);
  const labelId = $derived(`${id}-label`);
  const hintId = $derived(`${id}-hint`);
  const errorId = $derived(`${id}-error`);
  /** The browser's message for the control's failed constraint, once shown; `''` when none. */
  let nativeMessage = $state('');
  const appErrors = $derived(showErrors === 'always' || touched ? errors : []);
  const shownErrors = $derived(
    appErrors.length > 0 || !validate || nativeMessage === '' ? appErrors : [nativeMessage],
  );
  const invalid = $derived(shownErrors.length > 0);

  let root = $state<HTMLDivElement | null>(null);
  let focused = $state(false);
  let dirty = $state(false);
  let nativeFilled = $state(false);
  const filled = $derived(filledProp ?? nativeFilled);

  /** Whether `target` is inside the field, or inside a popup a control in it owns. */
  function within(target: EventTarget | null): boolean {
    if (!(target instanceof Node) || root === null) return false;
    if (root.contains(target)) return true;
    return Array.from(root.querySelectorAll('[aria-controls]')).some((owner) =>
      (owner.getAttribute('aria-controls') ?? '')
        .split(' ')
        .some((controlled) => document.getElementById(controlled)?.contains(target) === true),
    );
  }

  /** The native control this field labels, if it has constraint validation. */
  function nativeControl(): Validatable | undefined {
    const element = root?.ownerDocument.getElementById(id);
    return validatable(element) ? element : undefined;
  }

  async function leave(event: FocusEvent): Promise<void> {
    const next = event.relatedTarget;
    if (within(next)) return;
    // A control can move focus into its popup before the popup's owner names
    // it with `aria-controls` (bits-ui sets it on the next render): look again then.
    await tick();
    if (within(next)) return;
    focused = false;
    touched = true;
    const element = validate ? nativeControl() : undefined;
    if (element !== undefined)
      nativeMessage = element.validity.valid ? '' : element.validationMessage;
  }

  /** A submit (or `checkValidity()`) found the control invalid: show why, instead of the browser's bubble. */
  function onInvalid(event: Event): void {
    if (!validate || !validatable(event.target)) return;
    event.preventDefault();
    touched = true;
    nativeMessage = event.target.validationMessage;
    focusFirst(event.target);
  }

  function hasValue(element: EventTarget | null): boolean | undefined {
    if (
      element instanceof HTMLInputElement &&
      (element.type === 'checkbox' || element.type === 'radio')
    ) {
      return element.checked;
    }
    if (
      element instanceof HTMLInputElement ||
      element instanceof HTMLTextAreaElement ||
      element instanceof HTMLSelectElement
    ) {
      return element.value !== '';
    }
    return undefined;
  }

  function edited(event: Event): void {
    dirty = true;
    nativeFilled = hasValue(event.target) ?? nativeFilled;
    // Clear as soon as it is fixed; a new failure waits for the next leave.
    if (validatable(event.target) && event.target.validity.valid) nativeMessage = '';
  }

  /** Read the initial fill from the control the label names. */
  function readFill(node: HTMLDivElement): void {
    nativeFilled = hasValue(node.ownerDocument.getElementById(id)) ?? false;
  }

  const control = $derived<FieldControl>({
    id,
    labelId,
    describedBy: [hint === undefined ? '' : hintId, invalid ? errorId : '']
      .filter((part) => part !== '')
      .join(' '),
    invalid,
    required,
  });

  // The elements a `<label for>` can name; the platform handles those.
  const LABELABLE = 'button, input, meter, output, progress, select, textarea';

  // `<label for>` does nothing for a role-based control, so forward the click:
  // focus the control if it is focusable, else its first focusable descendant.
  const forwardClick = (): void => {
    const labelled = document.getElementById(id);
    if (labelled === null || labelled.matches(LABELABLE)) return;
    const target = focusable(labelled)
      ? labelled
      : Array.from(labelled.querySelectorAll<HTMLElement>('*')).find(focusable);
    target?.focus();
  };
</script>

{#snippet fieldLabel()}
  <!-- The click handler restores what `<label for>` does natively — a pointer
       shortcut to the control — for a control `for` cannot reach. Keyboard
       users reach the control itself with Tab, as with any label, so there is
       no key handler to add and the label stays non-interactive. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <label class="label" for={id} id={labelId} onclick={forwardClick}>
    <span>{label}</span>
    {#if required}
      <span class="text-error" aria-hidden="true">*</span>
      <span class="sr-only">{requiredLabel}</span>
    {/if}
  </label>
{/snippet}

<div
  {...rest}
  bind:this={root}
  {@attach readFill}
  data-focused={focused ? '' : undefined}
  data-touched={touched ? '' : undefined}
  data-dirty={dirty ? '' : undefined}
  data-filled={filled ? '' : undefined}
  data-invalid={invalid ? '' : undefined}
  onfocusin={(event) => {
    focused = true;
    onfocusin?.(event);
  }}
  onfocusout={(event) => {
    void leave(event);
    onfocusout?.(event);
  }}
  oninput={(event) => {
    edited(event);
    oninput?.(event);
  }}
  onchange={(event) => {
    edited(event);
    onchange?.(event);
  }}
  oninvalidcapture={chain(rest.oninvalidcapture, onInvalid)}
  class={['fieldset', className]}
>
  {#if help === undefined}
    {@render fieldLabel()}
  {:else}
    <div class="flex items-center gap-1">
      {@render fieldLabel()}
      {@render help()}
    </div>
  {/if}
  {@render children(control)}
  {#if hint !== undefined}
    <p class="fieldset-label" id={hintId}>{hint}</p>
  {/if}
  <FieldErrors errors={shownErrors} id={errorId} />
</div>
