<!-- @component
A text input that suggests completions as you type; the text is the value, and picking a suggestion writes it in. On bits-ui’s `Combobox`.
-->
<!--
  Autocomplete — free text with suggestions. Unlike `Combobox`, nothing is
  selected: `value` is whatever is in the input, a suggestion is only a
  faster way to type it, and `name` posts the text as typed.

  `mode` follows `aria-autocomplete`:
    list     the suggestions are filtered by the text (the default).
    none     the suggestions are shown as given; filter them yourself, say
             from a server.
    both     filtered, and the highlighted suggestion is previewed in the
             input, with the part not yet typed selected so the next key
             replaces it.
    inline   previewed in the input, the list unfiltered.
  A preview is never applied right after a deletion, so Backspace removes
  the completion rather than bringing it straight back.

  `inline` draws the list in the page instead of a popup, always present,
  as in a command palette.

  ARIA contract: bits-ui's combobox input (`role="combobox"`,
  `aria-expanded`, `aria-activedescendant`) and listbox; this file sets
  `aria-autocomplete` to the mode and names the input with the visible
  label. Keys during IME composition are left to the IME.

  Keyboard beyond bits-ui's: Enter with nothing highlighted closes the list
  and leaves the keydown to the form, so a wrapping form submits. Escape on
  a closed list clears the text.
-->
<script lang="ts">
  import { Combobox } from 'bits-ui';
  import { tick, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext } from '../context.svelte.ts';
  import { inputSize, type AutocompleteMode, type FieldSize } from './field-types.ts';
  import { createTextFilter, type TextFilter, type TextFilterMode } from './text-filter.ts';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'class' | 'children'> {
    /**
     * The text. Bindable.
     * @defaultValue `''`
     */
    value?: string | undefined;
    /** The suggestions. */
    suggestions: readonly string[];
    /**
     * Whether the text filters the list, and whether the highlighted
     * suggestion is previewed in the input.
     * @defaultValue `'list'`
     */
    mode?: AutocompleteMode | undefined;
    /**
     * How `list` and `both` match: a mode, or a function of `(suggestion, text)`.
     * @defaultValue `'contains'`
     */
    filter?: TextFilterMode | TextFilter | undefined;
    /** Show at most this many suggestions. */
    limit?: number | undefined;
    /**
     * Draw the list in the page, always present, instead of in a popup.
     * @defaultValue `false`
     */
    inline?: boolean | undefined;
    /** Visible label; names the input. */
    label: string;
    /** Placeholder in the input. */
    placeholder?: string | undefined;
    /** Posts the text under this name. */
    name?: string | undefined;
    /**
     * Shown when no suggestion matches.
     * @defaultValue `'No suggestions'`
     */
    emptyLabel?: string | undefined;
    /** Called with a suggestion the reader picked. */
    onPick?: ((suggestion: string) => void) | undefined;
    /** Replace a suggestion's row. */
    suggestion?: Snippet<[string]> | undefined;
    /** `FieldControl`: the input's id. */
    id?: string | undefined;
    /**
     * `FieldControl`: ids for `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the visible label's id. Not used — the `<label for>`
     * names the input; taken so a spread `FieldControl` doesn't leak it.
     */
    labelId?: string | undefined;
    /**
     * `FieldControl`: the field is in error.
     * @defaultValue `false`
     */
    invalid?: boolean | undefined;
    /**
     * `FieldControl`: the field must be filled.
     * @defaultValue `false`
     */
    required?: boolean | undefined;
    /**
     * Disables the input.
     * @defaultValue `false`
     */
    disabled?: boolean | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /**
     * Keep the label as the input's accessible name but hide it visually.
     * @defaultValue `false`
     */
    hideLabel?: boolean | undefined;
    /**
     * Render the popup into `<body>`.
     * @defaultValue `true`
     */
    portal?: boolean | undefined;
    /** Extra classes on the root, merged last. */
    class?: string | undefined;
  }

  let {
    value = $bindable(''),
    suggestions,
    mode = 'list',
    filter = 'contains',
    limit,
    inline = false,
    label,
    placeholder,
    name,
    emptyLabel = 'No suggestions',
    onPick,
    suggestion,
    id: idProp,
    describedBy = '',
    labelId: _labelId,
    invalid = false,
    required = false,
    disabled = false,
    size = 'md',
    hideLabel = false,
    portal = true,
    class: className,
    ...rest
  }: Props = $props();

  const context = getComponentsContext();
  const uid = $props.id();
  const inputId = $derived(idProp ?? uid);

  const matches = $derived(
    typeof filter === 'function' ? filter : createTextFilter(filter, context.locale()),
  );
  const filters = $derived(mode === 'list' || mode === 'both');
  const previews = $derived(mode === 'both' || mode === 'inline');

  /** What the reader typed, before any preview was added to it. */
  // svelte-ignore state_referenced_locally
  let typed = $state(value);
  let popupOpen = $state(false);
  const open = $derived(inline || popupOpen);
  let highlighted = $state<string | undefined>();
  /** The last edit deleted text: don't complete until the next insertion. */
  let deleting = false;
  let input = $state<HTMLInputElement | null>(null);

  const visible = $derived.by(() => {
    const listed = filters ? suggestions.filter((entry) => matches(entry, typed)) : suggestions;
    return limit === undefined ? listed : listed.slice(0, limit);
  });

  const setText = (text: string): void => {
    value = text;
    if (input !== null && input.value !== text) input.value = text;
  };

  /** Write the highlighted suggestion into the input, the untyped rest selected. */
  const preview = (entry: string): void => {
    highlighted = entry;
    if (!previews || deleting || input === null) return;
    const folded = typed.toLocaleLowerCase();
    if (folded === '' || !entry.toLocaleLowerCase().startsWith(folded)) return;
    setText(typed + entry.slice(typed.length));
    input.setSelectionRange(typed.length, entry.length);
  };

  const pick = (entry: string): void => {
    if (entry === '') return;
    typed = entry;
    setText(entry);
    onPick?.(entry);
  };

  const oninput = async (event: Event & { currentTarget: HTMLInputElement }): Promise<void> => {
    deleting = event instanceof InputEvent && event.inputType.startsWith('delete');
    typed = event.currentTarget.value;
    value = typed;
    popupOpen = true;
    // An unfiltered list may keep the same row highlighted, which fires no
    // `onHighlight`: preview it again against the new text.
    await tick();
    if (highlighted !== undefined) preview(highlighted);
  };

  const onkeydown = (event: KeyboardEvent): void => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && !popupOpen && !inline && value !== '') {
      typed = '';
      setText('');
      return;
    }
    if (event.key === 'Enter' && highlighted === undefined) popupOpen = false;
  };
</script>

{#snippet rows()}
  {#each visible as entry (entry)}
    <Combobox.Item
      value={entry}
      label={entry}
      onHighlight={() => preview(entry)}
      onUnhighlight={() => {
        if (highlighted === entry) highlighted = undefined;
      }}
      class="rounded-field data-highlighted:bg-base-200 flex cursor-pointer items-center gap-3 px-3 py-2 forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]"
    >
      {#if suggestion}{@render suggestion(entry)}{:else}{entry}{/if}
    </Combobox.Item>
  {:else}
    <p class="fieldset-label px-3 py-2">{emptyLabel}</p>
  {/each}
{/snippet}

<div {...rest} class={['fieldset w-full', className]}>
  <label class={['label', hideLabel && 'sr-only']} for={inputId}>{label}</label>

  <Combobox.Root
    type="single"
    bind:open={() => open, (next) => (popupOpen = next)}
    bind:value={() => '', pick}
    {disabled}
  >
    <Combobox.Input
      bind:ref={input}
      id={inputId}
      defaultValue={value}
      {name}
      {placeholder}
      {required}
      autocomplete="off"
      aria-autocomplete={mode}
      aria-describedby={describedBy === '' ? undefined : describedBy}
      aria-invalid={invalid ? 'true' : undefined}
      {oninput}
      {onkeydown}
      class={['input w-full', inputSize[size], invalid && 'input-error']}
    />

    {#if inline}
      <Combobox.ContentStatic
        class="menu bg-base-100 rounded-box border-base-300 mt-2 w-full border p-2"
      >
        <Combobox.Viewport>{@render rows()}</Combobox.Viewport>
      </Combobox.ContentStatic>
    {:else}
      <Combobox.Portal disabled={!portal}>
        <Combobox.Content
          sideOffset={4}
          class="menu bg-base-100 rounded-box border-base-300 z-50 max-h-72 w-(--bits-combobox-anchor-width) min-w-48 overflow-auto border p-2 shadow-md"
        >
          <Combobox.Viewport>{@render rows()}</Combobox.Viewport>
        </Combobox.Content>
      </Combobox.Portal>
    {/if}
  </Combobox.Root>
</div>
