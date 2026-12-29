<!-- @component
Text that reads as plain content until its edit button opens an input; saves through an async callback and shows only what it accepted.
-->
<!--
  Editable — rename in place: a garden's name in its header, a bed's label.

  Hand-rolled, and why that is fine: no bits-ui primitive exists, and there
  is no focus trap or popup to manage. It is an input and three buttons,
  composed from `TextInput` / `Textarea` and `Button`.

  ARIA and keyboard contract (no APG pattern):
  - The preview is the text (or the `preview` snippet, which can be the
    page's heading) followed by a real button named `editLabel(label)`
    ("Edit garden name"). The button sits after the preview, never inside
    it, so a heading never holds a button.
  - Opening moves focus to the input, named by `label`, with its text
    selected. Enter saves a single line, Ctrl/Cmd+Enter a multiline one;
    Escape cancels. Blur does nothing: a save that fails silently on blur
    is the bug this exists to avoid.
  - While saving the Save button is `loading` (disabled, `aria-busy`, its
    name kept).
  - `onSubmit` resolves to the value to show, so a trimmed or normalised
    name comes back as the server stored it. On success the editor closes
    and focus returns to the edit button. A throw keeps the editor open
    with the old value, marks the input invalid and shows the error's
    message (or `failureMessage`) in a `role="alert"` region.
  - Unmounting mid-save aborts the signal.
-->
<script lang="ts">
  import { Pencil } from '@lucide/svelte';
  import { onMount, tick, type Snippet } from 'svelte';
  import Button from '../ui/Button.svelte';
  import FieldErrors from './FieldErrors.svelte';
  import Textarea from './Textarea.svelte';
  import TextInput from './TextInput.svelte';

  interface Props {
    /** The current, accepted value. Bindable. */
    value: string;
    /** Persist an edit. Resolves to what should be shown (normally `next`); a throw keeps the editor open. */
    onSubmit: (next: string, signal: AbortSignal) => Promise<string>;
    /** Accessible name of the input, e.g. "Garden name". */
    label: string;
    /**
     * Several lines (`Textarea`) rather than one (`TextInput`).
     * @defaultValue `false`
     */
    multiline?: boolean | undefined;
    /**
     * Whether the editor is open. Bindable.
     * @defaultValue `false`
     */
    editing?: boolean | undefined;
    /**
     * The edit button's accessible name.
     * @defaultValue `(label) => \`Edit ${label.toLowerCase()}\``
     */
    editLabel?: ((label: string) => string) | undefined;
    /**
     * The save button's text.
     * @defaultValue `'Save'`
     */
    saveLabel?: string | undefined;
    /**
     * The cancel button's text.
     * @defaultValue `'Cancel'`
     */
    cancelLabel?: string | undefined;
    /**
     * Shown in the preview when `value` is empty.
     * @defaultValue `'Untitled'`
     */
    placeholder?: string | undefined;
    /**
     * Shown when `onSubmit` throws something without a message.
     * @defaultValue `'Could not save'`
     */
    failureMessage?: string | undefined;
    /** How the preview renders, e.g. as the page's heading. Receives the value, or `placeholder` when empty. */
    preview?: Snippet<[string]> | undefined;
    /**
     * Hide the edit button.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /** Extra classes on the wrapper. */
    class?: string | undefined;
  }

  let {
    value = $bindable(),
    onSubmit,
    label,
    multiline = false,
    editing = $bindable(false),
    editLabel = (name: string) => `Edit ${name.toLowerCase()}`,
    saveLabel = 'Save',
    cancelLabel = 'Cancel',
    placeholder = 'Untitled',
    failureMessage = 'Could not save',
    preview,
    disabled = false,
    class: className,
  }: Props = $props();

  const uid = $props.id();
  const inputId = `${uid}-input`;
  const errorId = `${uid}-error`;

  let draft = $state('');
  let saving = $state(false);
  let errors = $state<readonly string[]>([]);
  let editButton = $state<HTMLButtonElement | null>(null);
  let controller: AbortController | undefined;

  async function open(): Promise<void> {
    draft = value;
    errors = [];
    editing = true;
    await tick();
    const input = document.getElementById(inputId);
    if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
      input.focus();
      input.select();
    }
  }

  async function close(): Promise<void> {
    editing = false;
    errors = [];
    await tick();
    editButton?.focus();
  }

  async function save(): Promise<void> {
    if (saving) return;
    saving = true;
    controller = new AbortController();
    try {
      value = await onSubmit(draft, controller.signal);
      saving = false;
      await close();
    } catch (error) {
      saving = false;
      if (controller.signal.aborted) return;
      errors = [error instanceof Error && error.message !== '' ? error.message : failureMessage];
    }
  }

  function keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      void close();
    } else if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void save();
    }
  }

  onMount(() => () => controller?.abort());

  const Field = $derived(multiline ? Textarea : TextInput);
  const failed = $derived(errors.length > 0);
  const shown = $derived(value === '' ? placeholder : value);
</script>

<div class={['flex flex-col gap-1', className]}>
  {#if editing}
    <div class="flex items-start gap-2">
      <div class="grow">
        <Field
          id={inputId}
          aria-label={label}
          bind:value={draft}
          invalid={failed}
          describedBy={failed ? errorId : ''}
          aria-busy={saving ? 'true' : undefined}
          onkeydown={keydown}
        />
      </div>
      <div class="join">
        <Button
          tone="primary"
          size="sm"
          class="join-item"
          loading={saving}
          onclick={() => void save()}
        >
          {saveLabel}
        </Button>
        <Button size="sm" class="join-item" onclick={() => void close()}>{cancelLabel}</Button>
      </div>
    </div>
    <FieldErrors {errors} id={errorId} />
  {:else}
    <div class="flex items-center gap-1">
      {#if preview}
        {@render preview(shown)}
      {:else}
        <span class={[value === '' && 'text-base-content/60']}>{shown}</span>
      {/if}
      {#if !disabled}
        <button
          bind:this={editButton}
          type="button"
          class="btn btn-ghost btn-xs btn-square"
          aria-label={editLabel(label)}
          onclick={() => void open()}
        >
          <Pencil class="size-3.5" aria-hidden="true" />
        </button>
      {/if}
    </div>
  {/if}
</div>
