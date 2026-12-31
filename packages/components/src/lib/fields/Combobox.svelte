<!-- @component
A single-select typeahead over a static list or an asynchronous search, on bits-ui’s `Combobox`.
-->
<!--
  Combobox — a single-select typeahead over a static list OR an asynchronous
  search, on bits-ui's `Combobox`.

  The previous generation of this component hand-rolled the APG combobox
  pattern: an `<input role="combobox">`, a `<ul role="listbox">`, an
  `activeIndex`, wrap-around arrow keys, Home/End, and a blur timeout to let a
  pointerdown on an option land before the list closed. All of that is
  bits-ui's here. What is NOT bits-ui's, and is what this file is actually
  about, is the SEARCH LIFECYCLE.

  The search lifecycle (`latest-search.svelte.ts`, shared with `TagsInput`),
  in the order the problems bite:

    debounce         a keystroke does not start a request; `debounceMs` of
                     quiet does.
    latest-wins      each request gets an `AbortController`, and starting a
                     new one aborts the last. A superseded request is
                     cancelled rather than merely ignored, so a slow first
                     response cannot overwrite a fast second one.
    stale-while-     the previous results stay on screen while the next
      revalidate     request is in flight, with `pending` true. Clearing the
                     list on every keystroke makes the dropdown strobe and
                     costs the reader the thing they were about to pick.

  ARIA contract: bits-ui gives the input `role="combobox"`,
  `aria-autocomplete="list"`, `aria-expanded` and `aria-activedescendant`
  pointing at the highlighted option; the panel is `role="listbox"` and each
  row `role="option"` with `aria-selected`. The visible `<label>` names the
  input through `for`/`id`; `errorMessage` is a `role="alert"` paragraph the
  input is NOT described by, because a search failure is about the list rather
  than about the value.

  One behaviour is preserved from the hand-rolled version on purpose:
  **Enter with nothing highlighted must not prevent a wrapping `<form>` from
  submitting.** A search box that sits in a plain GET form has to keep working
  when the list is empty or the reader never opened it. bits-ui's input
  `preventDefault`s Enter whenever the panel is open, so the handler below
  closes the panel first when nothing is highlighted: with the panel closed,
  bits-ui treats Enter as an interaction key and returns without touching the
  event, and the form submits. `highlighted` is tracked through the items'
  own `onHighlight` / `onUnhighlight` callbacks, which is the only place
  bits-ui surfaces it.

  Note what that means in practice: bits-ui puts the cursor on the first
  candidate as soon as typing produces one, so with matches on screen Enter
  COMMITS. The fall-through happens where it matters — a query that matched
  nothing, or a panel the reader never opened — which is exactly the case a
  no-JS search form depends on.

  `postedValue="query"` turns the widget into a search box, and changes two
  things. The `name` moves onto the visible `<input>`, so the form posts the
  typed text, and it does so with JavaScript off because the server-rendered
  input is the posted control. And Enter submits the form unless the reader
  MOVED to an option with the keyboard (`navigated`): bits-ui's
  auto-highlight of the first candidate does not count, so typing a query and
  pressing Enter searches for that query instead of opening the first
  suggestion. Clicking an option still commits it.

  **Creating.** With `onCreate`, a query that matches no option's label
  exactly ends the list with a "Create ‘query’" option. Choosing it calls
  `onCreate(query, signal)` and selects the item it resolves to, which is
  kept so its label and id stay known even though no search returned it.
  While it runs the input is `aria-busy` and a polite status says
  `creatingLabel`; a rejection shows `createErrorLabel` as an alert and
  leaves the selection as it was. Typing again, or unmounting, aborts it.

  **Filtering.** A static list is filtered by `filter`: `'contains'` (the
  default) or `'wordStart'`, both ignoring case and accents and folding case
  by the context's locale, or a function of your own. An asynchronous search
  is never filtered here: the server's results are shown as they are.

  **Escape** closes an open list; on a closed one it clears the text and the
  selection, as a native search field does.

  **Multiple.** `multiple` binds `values` (ids) instead of `value`. Each
  chosen item is a chip in a `role="list"` before the input, with a remove
  button named by `removeLabel(label)`, and leaves the list of options.
  Choosing clears the text so the reader can type the next one. Backspace in
  an empty input, or the arrow towards the chips with the caret at the start,
  moves to the last chip's remove button; on one, Left and Right move between
  chips (Right past the last returns to the input, both swapped in RTL) and
  Delete or Backspace removes it. Focus lands on the chip that took its
  place, else the one before, else the input. Adds and removes are announced
  through `addedMessage` / `removedMessage`. Escape on a closed list clears
  only the text. `name` posts one hidden input per id; `postedValue` is
  ignored.

  **Required.** In id mode the posted id rides on a visually hidden text
  input (not `type="hidden"`, which the browser never validates) that carries
  `required`, so a wrapping form won't submit until an item is chosen;
  typed text that picked nothing doesn't count. Focus sent to it moves on to
  the visible input. In query mode the visible input is the posted control
  and takes `required` itself.

  **Autofill.** The visible input is `autocomplete="off"`: what the reader
  types is a search. `autocomplete` puts a token on the posted id input
  instead, so the browser's autofill can fill the field; the filled text is
  matched against each static item's id, then its label, and selects that
  item. Text that names no item is undone.
-->
<script lang="ts" generics="T">
  import { onMount, tick } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { Combobox } from 'bits-ui';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getComponentsContext, readingDirection } from '../context.svelte.ts';
  import { arrowKeys } from '../ui/list-navigation.ts';
  import { inputSize, type FieldSize } from './field-types.ts';
  import {
    createTextFilter,
    foldText,
    type TextFilter,
    type TextFilterMode,
  } from './text-filter.ts';
  import { LatestSearch } from './latest-search.svelte.ts';
  import ChipBox from './ChipBox.svelte';

  /** Keys of the root `<div>`'s attributes that this component claims for itself. */
  type OwnKeys = 'id' | 'class' | 'children';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, OwnKeys> {
    /** The selected item's id. Bindable. Unused with `multiple`. */
    value?: string | undefined;
    /** Pick several items, shown as removable chips, bound through `values`. */
    multiple?: boolean | undefined;
    /**
     * The chosen items' ids, in the order they were picked, with `multiple`. Bindable.
     * @defaultValue `[]`
     */
    values?: string[] | undefined;
    /**
     * A chip's remove button name, from the item's label.
     * @defaultValue `` (label) => `Remove ${label}` ``
     */
    removeLabel?: ((label: string) => string) | undefined;
    /**
     * Announced when `multiple` adds an item.
     * @defaultValue `` (label) => `${label} added` ``
     */
    addedMessage?: ((label: string) => string) | undefined;
    /**
     * Announced when `multiple` removes an item.
     * @defaultValue `` (label) => `${label} removed` ``
     */
    removedMessage?: ((label: string) => string) | undefined;
    /** A static list, filtered here by label. Ignored when `onSearch` is set. */
    items?: readonly T[] | undefined;
    /**
     * How a static list is matched against the text: a mode, or a function of
     * `(label, query)`. Not applied to `onSearch` results.
     * @defaultValue `'contains'`
     */
    filter?: TextFilterMode | TextFilter | undefined;
    /**
     * Fetch matches for a query. Debounced by `debounceMs`; `signal` aborts
     * when a newer query supersedes this one, so pass it to `fetch`.
     */
    onSearch?: ((query: string, signal: AbortSignal) => Promise<readonly T[]>) | undefined;
    /**
     * Quiet period before a search starts, in milliseconds.
     * @defaultValue `150`
     */
    debounceMs?: number | undefined;
    /** The item's stable id — what `value` holds and what the hidden input posts. */
    getId: (item: T) => string;
    /** The item's human-readable text. */
    getLabel: (item: T) => string;
    /** Optional short chip on the right of a row. */
    getBadge?: ((item: T) => string | undefined) | undefined;
    /** Visible label; names the input. */
    label: string;
    /** Placeholder in the input. */
    placeholder?: string | undefined;
    /**
     * Posted field name. With `postedValue="id"` it renders a hidden input
     * carrying the selected id; with `postedValue="query"` it goes on the
     * visible input, which posts the typed text.
     */
    name?: string | undefined;
    /**
     * What the field under `name` posts: the selected item's id, or the typed
     * query text. `'query'` makes the input itself the posted control (so a
     * plain GET search form works with JavaScript off) and makes Enter submit
     * the form unless the reader arrowed to an option.
     * @defaultValue `'id'`
     */
    postedValue?: 'id' | 'query' | undefined;
    /** Text in the input at mount, such as the current search. A selected item's label wins. */
    initialQuery?: string | undefined;
    /** Called with the raw input text on every keystroke. */
    onQueryChange?: ((query: string) => void) | undefined;
    /** Called with the item the reader committed (click, or Enter on a highlighted row). */
    onSelect?: ((item: T) => void) | undefined;
    /**
     * Shown when a settled search returned nothing.
     * @defaultValue `'No matches'`
     */
    emptyLabel?: string | undefined;
    /**
     * Shown while the first search for a query is in flight.
     * @defaultValue `'Searching…'`
     */
    pendingLabel?: string | undefined;
    /** A caller-owned failure, rendered as an alert under the input. */
    errorMessage?: string | undefined;
    /** `FieldControl`: the input's id. */
    id?: string | undefined;
    /**
     * `FieldControl`: ids for `aria-describedby`.
     * @defaultValue `''`
     */
    describedBy?: string | undefined;
    /**
     * `FieldControl`: the visible label's id. Not used — this control is
     * labelable, so the `FormField`'s `<label for>` already names it; taken
     * here so a spread `FieldControl` does not leak it as an attribute.
     */
    labelId?: string | undefined;
    /** `FieldControl`: the field is in error. */
    invalid?: boolean | undefined;
    /** `FieldControl`: the field must be filled. */
    required?: boolean | undefined;
    /**
     * An autofill token (`country-name`, `address-level1`) for the posted id
     * input, so the browser's autofill can choose an item: what it fills is
     * matched against each item's id, then its label, ignoring case and
     * accents. Static `items`, single selection, with `name` or `required`.
     */
    autocomplete?: AutoFill | undefined;
    /** Disables the input. */
    disabled?: boolean | undefined;
    /**
     * daisyUI size step.
     * @defaultValue `'md'`
     */
    size?: FieldSize | undefined;
    /** Extra classes on the root, merged last. */
    class?: string | undefined;
    /** Extra classes on the `<input>`, merged last (e.g. daisyUI `join-item`). */
    inputClass?: string | undefined;
    /** Keep the label as the input's accessible name but hide it visually. */
    hideLabel?: boolean | undefined;
    /**
     * Portal the listbox to `<body>`. `false` renders it inside this
     * component's root instead; it still floats over the layout.
     * @defaultValue `true`
     */
    portal?: boolean | undefined;
    /** Replace a row's contents. */
    item?: Snippet<[T]> | undefined;
    /**
     * Create an item from the typed query; the item it resolves to is selected.
     * `signal` aborts when the reader types again or the field unmounts.
     */
    onCreate?: ((query: string, signal: AbortSignal) => Promise<T>) | undefined;
    /**
     * The create option's text.
     * @defaultValue `` (query) => `Create “${query}”` ``
     */
    createLabel?: ((query: string) => string) | undefined;
    /**
     * Announced while `onCreate` runs.
     * @defaultValue `'Creating…'`
     */
    creatingLabel?: string | undefined;
    /**
     * Shown when `onCreate` rejects.
     * @defaultValue `'Couldn’t create it.'`
     */
    createErrorLabel?: string | undefined;
    /** Rendered after the rows — a "see all" link, a hint. */
    footer?: Snippet<[{ query: string; pending: boolean }]> | undefined;
    /** Replaces `emptyLabel` when a settled search returned nothing. */
    empty?: Snippet<[{ query: string }]> | undefined;
  }

  let {
    value = $bindable(),
    multiple = false,
    values = $bindable([]),
    removeLabel = (text) => `Remove ${text}`,
    addedMessage = (text) => `${text} added`,
    removedMessage = (text) => `${text} removed`,
    items,
    filter = 'contains',
    onSearch,
    debounceMs = 150,
    getId,
    getLabel,
    getBadge,
    label,
    placeholder,
    name,
    postedValue = 'id',
    initialQuery,
    onQueryChange,
    onSelect,
    emptyLabel = 'No matches',
    pendingLabel = 'Searching…',
    errorMessage,
    id: idProp,
    describedBy = '',
    labelId: _labelId,
    invalid = false,
    required = false,
    autocomplete,
    disabled = false,
    size = 'md',
    class: className,
    inputClass,
    hideLabel = false,
    portal = true,
    item,
    footer,
    empty,
    onCreate,
    createLabel = (text) => `Create “${text}”`,
    creatingLabel = 'Creating…',
    createErrorLabel = 'Couldn’t create it.',
    ...rest
  }: Props = $props();

  /** The create option's value: not an id any caller's `getId` returns. */
  const CREATE_VALUE = '\u0000create';

  const context = getComponentsContext();
  const matches = $derived(
    typeof filter === 'function' ? filter : createTextFilter(filter, context.locale()),
  );

  const uid = $props.id();
  const inputId = $derived(idProp ?? uid);

  // Only the initial value seeds the text; later changes come from typing.
  // svelte-ignore state_referenced_locally
  let query = $state(initialQuery ?? '');
  let open = $state(false);
  const searcher = new LatestSearch<T>(
    () => onSearch,
    () => debounceMs,
  );
  const results = $derived(searcher.results);
  const pending = $derived(searcher.pending);
  const searchError = $derived(searcher.error);
  /** The id of the row bits-ui currently has under the cursor, if any. */
  let highlighted = $state<string | undefined>();
  /** The reader moved the cursor with the keyboard since they last typed. */
  let navigated = false;

  /** Items `onCreate` returned: no search may have listed them. */
  let created = $state<readonly T[]>([]);
  let creating = $state(false);
  let createFailed = $state(false);
  let createController: AbortController | undefined;

  /** Static mode filters locally; async mode shows whatever last settled. */
  const listed = $derived.by(() => {
    if (onSearch !== undefined) return results;
    const all = [...(items ?? []), ...created];
    if (query.trim() === '') return all;
    return all.filter((entry) => matches(getLabel(entry), query));
  });
  /** With `multiple`, a chosen item leaves the list: its chip stands for it. */
  const visible = $derived(
    multiple ? listed.filter((entry) => !values.includes(getId(entry))) : listed,
  );

  /** Chosen items by id, so a chip keeps its label after the search that found it moves on. */
  const picked = new SvelteMap<string, T>();
  const labelOf = (entryId: string): string => {
    const known =
      picked.get(entryId) ??
      [...(items ?? []), ...created].find((entry) => getId(entry) === entryId);
    return known === undefined ? entryId : getLabel(known);
  };
  const chips = $derived(values.map((entryId) => ({ key: entryId, label: labelOf(entryId) })));
  let announcement = $state('');
  let removeButtons: (HTMLButtonElement | null)[] = $state([]);

  const trimmedQuery = $derived(query.trim());
  const canCreate = $derived.by(() => {
    if (onCreate === undefined || creating || trimmedQuery === '') return false;
    const locale = context.locale();
    const needle = foldText(trimmedQuery, locale);
    return !visible.some((entry) => foldText(getLabel(entry), locale) === needle);
  });

  const selectedLabel = $derived.by(() => {
    if (value === undefined) return undefined;
    const match = [...(items ?? []), ...created].find((entry) => getId(entry) === value);
    return match === undefined ? undefined : getLabel(match);
  });

  /** Seeds bits-ui's input text once, at mount. */
  const initialText = $derived(selectedLabel ?? initialQuery);

  const postsQuery = $derived(!multiple && postedValue === 'query');

  /** With `multiple`, one hidden input per id carries `name`. */
  const postedIds = $derived(multiple && name !== undefined ? values : []);
  /**
   * The visually hidden input that posts the id (single) and carries
   * `required`; none in query mode, where the visible input does both.
   */
  const constraint = $derived.by(() => {
    if (postsQuery || !((!multiple && name !== undefined) || (required && !disabled)))
      return undefined;
    return multiple ? { name: undefined, value: values.join(' ') } : { name, value: value ?? '' };
  });

  /** With `multiple` the input is bare: the chip box around it wears the daisyUI `input`. */
  const inputClasses = $derived(
    multiple
      ? ['min-w-24 grow', inputClass]
      : ['input w-full', inputSize[size], invalid && 'input-error', inputClass],
  );

  const visibleError = $derived(
    errorMessage ?? (createFailed ? createErrorLabel : undefined) ?? searchError,
  );

  onMount(() => () => {
    searcher.dispose();
    createController?.abort();
  });

  let input = $state<HTMLInputElement | null>(null);

  const create = async (text: string): Promise<void> => {
    if (onCreate === undefined) return;
    createController?.abort();
    const controller = new AbortController();
    createController = controller;
    creating = true;
    createFailed = false;
    try {
      const entry = await onCreate(text, controller.signal);
      if (controller.signal.aborted) return;
      created = [...created, entry];
      if (multiple) {
        add(entry);
        return;
      }
      value = getId(entry);
      query = getLabel(entry);
      if (input !== null) input.value = query;
      onSelect?.(entry);
    } catch {
      if (!controller.signal.aborted) createFailed = true;
    } finally {
      if (createController === controller) creating = false;
    }
  };

  const clearText = (): void => {
    query = '';
    if (input !== null) input.value = '';
    navigated = false;
    searcher.clear();
    onQueryChange?.('');
  };

  const add = (entry: T): void => {
    const entryId = getId(entry);
    if (values.includes(entryId)) return;
    picked.set(entryId, entry);
    values = [...values, entryId];
    announcement = addedMessage(getLabel(entry));
    onSelect?.(entry);
    // bits-ui writes the chosen label into the input after a pick returns.
    void tick().then(clearText);
  };

  const remove = async (index: number): Promise<void> => {
    const removed = values[index];
    if (removed === undefined) return;
    const removedLabel = labelOf(removed);
    values = values.filter((_, at) => at !== index);
    picked.delete(removed);
    announcement = removedMessage(removedLabel);
    await tick();
    (removeButtons[index] ?? removeButtons[index - 1] ?? input)?.focus();
  };

  const focusChip = (index: number): void => {
    (removeButtons[index] ?? input)?.focus();
  };

  /** The browser autofilled the posted input: choose the item it names, or undo it. */
  const autofilled = (event: Event & { currentTarget: HTMLInputElement }): void => {
    const filled = foldText(event.currentTarget.value.trim(), context.locale());
    const entry = multiple
      ? undefined
      : (items ?? []).find(
          (candidate) =>
            foldText(getId(candidate), context.locale()) === filled ||
            foldText(getLabel(candidate), context.locale()) === filled,
        );
    if (entry === undefined) {
      event.currentTarget.value = constraint?.value ?? '';
      return;
    }
    value = getId(entry);
    query = getLabel(entry);
    if (input !== null) input.value = query;
    onSelect?.(entry);
  };

  const choose = (next: string): void => {
    if (next === CREATE_VALUE) {
      void create(trimmedQuery);
      return;
    }
    if (multiple) {
      const entry = visible.find((candidate) => getId(candidate) === next);
      if (entry !== undefined) add(entry);
      return;
    }
    value = next === '' ? undefined : next;
    if (next === '' || onSelect === undefined) return;
    const chosen = visible.find((entry) => getId(entry) === next);
    if (chosen !== undefined) onSelect(chosen);
  };

  const typed = (event: Event & { currentTarget: HTMLInputElement }): void => {
    query = event.currentTarget.value;
    navigated = false;
    createController?.abort();
    createFailed = false;
    onQueryChange?.(query);
    if (onSearch === undefined) {
      open = true;
      return;
    }
    if (query.trim() === '') {
      searcher.clear();
      open = false;
      return;
    }
    open = true;
    searcher.schedule(query);
  };

  const navigationKeys = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp']);

  /** Escape on a closed list empties the field, as a native search input does. */
  const clear = (): void => {
    clearText();
    if (!multiple) choose('');
  };

  /** Left and Right swap in RTL, where the chips run right to left. */
  const chipKeys = $derived(arrowKeys('horizontal', readingDirection(context)));

  /** Backspace in an empty input, or the arrow towards the chips at its start, moves into the chips. */
  const reachesChips = (event: KeyboardEvent): boolean => {
    if (!multiple || values.length === 0) return false;
    if (event.key === 'Backspace') return query === '';
    const target = event.currentTarget as HTMLInputElement;
    return (
      chipKeys.previous.includes(event.key) &&
      target.selectionStart === 0 &&
      target.selectionEnd === 0
    );
  };

  const removeKeys = new Set(['Delete', 'Backspace']);

  const chipKeydown = (event: KeyboardEvent, index: number): void => {
    if (removeKeys.has(event.key)) {
      event.preventDefault();
      void remove(index);
    } else if (chipKeys.previous.includes(event.key)) {
      event.preventDefault();
      focusChip(Math.max(0, index - 1));
    } else if (chipKeys.next.includes(event.key)) {
      event.preventDefault();
      focusChip(index + 1);
    }
  };

  const keydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && !open && (query !== '' || (!multiple && value !== undefined))) {
      clear();
      return;
    }
    if (reachesChips(event)) {
      event.preventDefault();
      focusChip(values.length - 1);
      return;
    }
    if (navigationKeys.has(event.key)) {
      navigated = true;
      return;
    }
    if (event.key !== 'Enter') return;
    // In query mode a highlight the reader did not move to is bits-ui's
    // auto-highlight, not a choice: treat it as nothing highlighted.
    const committing = highlighted !== undefined && (!postsQuery || navigated);
    if (committing) return;
    // Nothing to commit. Close first so bits-ui's own Enter branch takes the
    // closed path, which returns without `preventDefault` — that is what lets
    // a wrapping form submit.
    open = false;
  };
</script>

{#snippet comboInput()}
  <Combobox.Input
    bind:ref={input}
    id={inputId}
    {...initialText === undefined ? {} : { defaultValue: initialText }}
    {...postsQuery && name !== undefined ? { name } : {}}
    required={postsQuery && required ? true : undefined}
    {placeholder}
    autocomplete="off"
    aria-describedby={describedBy === '' ? undefined : describedBy}
    aria-invalid={invalid ? 'true' : undefined}
    aria-required={multiple && required ? 'true' : undefined}
    aria-busy={creating ? 'true' : undefined}
    oninput={typed}
    onkeydown={keydown}
    class={inputClasses}
  />
{/snippet}

{#snippet createOption()}
  <Combobox.Item
    value={CREATE_VALUE}
    label={createLabel(trimmedQuery)}
    onHighlight={() => (highlighted = CREATE_VALUE)}
    onUnhighlight={() => {
      if (highlighted === CREATE_VALUE) highlighted = undefined;
    }}
    class="rounded-field data-highlighted:bg-base-200 flex cursor-pointer items-center gap-3 px-3 py-2 forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]"
  >
    {createLabel(trimmedQuery)}
  </Combobox.Item>
{/snippet}

<div {...rest} class={['fieldset relative w-full', className]}>
  <label class={['label', hideLabel && 'sr-only']} for={inputId}>{label}</label>

  <Combobox.Root
    type="single"
    bind:open
    bind:value={() => value ?? '', choose}
    {disabled}
    {required}
  >
    {#if multiple}
      <ChipBox
        {chips}
        {removeLabel}
        bind:buttons={removeButtons}
        onRemove={(index) => void remove(index)}
        onChipKeydown={chipKeydown}
        {disabled}
        {invalid}
        {size}
      >
        {@render comboInput()}
      </ChipBox>
    {:else}
      {@render comboInput()}
    {/if}

    <Combobox.Portal disabled={!portal}>
      <Combobox.Content
        sideOffset={4}
        class="menu bg-base-100 rounded-box border-base-300 z-50 max-h-72 min-w-64 overflow-auto border p-2 shadow-md"
      >
        <Combobox.Viewport>
          {#each visible as entry (getId(entry))}
            {const entryId = $derived(getId(entry))}
            {const badge = $derived(getBadge?.(entry))}
            <Combobox.Item
              value={entryId}
              label={getLabel(entry)}
              onHighlight={() => (highlighted = entryId)}
              onUnhighlight={() => {
                if (highlighted === entryId) highlighted = undefined;
              }}
              class="rounded-field data-highlighted:bg-base-200 flex cursor-pointer items-center justify-between gap-3 px-3 py-2 data-disabled:opacity-50 forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight]"
            >
              {#if item}
                {@render item(entry)}
              {:else}
                <span>{getLabel(entry)}</span>
                {#if badge !== undefined}
                  <span class="badge badge-ghost badge-sm">{badge}</span>
                {/if}
              {/if}
            </Combobox.Item>
          {/each}

          {#if canCreate}
            {@render createOption()}
          {/if}

          {#if visible.length === 0 && !canCreate}
            {#if pending}
              <p class="fieldset-label px-3 py-2">{pendingLabel}</p>
            {:else if empty}
              {@render empty({ query })}
            {:else}
              <p class="fieldset-label px-3 py-2">{emptyLabel}</p>
            {/if}
          {/if}

          {#if footer}
            {@render footer({ query, pending })}
          {/if}
        </Combobox.Viewport>
      </Combobox.Content>
    </Combobox.Portal>
  </Combobox.Root>

  <!--
    In id mode the posted value is the id, not the typed text: bits-ui's own
    hidden input is not used, because `name` here means "post the selection"
    and nothing else about the widget should depend on it. In query mode the
    visible input above carries `name` instead.
  -->
  {#each postedIds as postedId (postedId)}
    <input type="hidden" {name} value={postedId} {disabled} />
  {/each}
  {#if constraint !== undefined}
    <input
      name={constraint.name}
      value={constraint.value}
      required={required && !disabled ? true : undefined}
      autocomplete={multiple ? undefined : autocomplete}
      oninput={autofilled}
      tabindex="-1"
      aria-hidden="true"
      onfocus={() => input?.focus()}
      class="pointer-events-none absolute size-px opacity-0"
    />
  {/if}

  <p class="sr-only" role="status">{creating ? creatingLabel : announcement}</p>

  {#if visibleError !== undefined}
    <p class="text-error pt-1 text-sm" role="alert">{visibleError}</p>
  {/if}
</div>
