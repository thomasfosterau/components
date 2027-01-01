<!-- @component
Renders an `@thomasfosterau/effect-forms-svelte` `defineEntityForm` or `defineForm` definition through this library’s field primitives.
-->
<!--
  EntityForm — the generic renderer for an `@thomasfosterau/effect-forms-svelte`
  `defineEntityForm` or `defineForm` definition: it walks `definition.entriesFor(mode)` and
  renders each entry through this library's field primitives —
  `FormField` + `TextInput` / `DateInput` / `Textarea` / `Select` for scalars
  and selects, and the entry's own component for a bespoke widget (a picker,
  a contributor list), bridged through the widget contract below.

  The one component of this package that touches Effect, which is why it is a
  separate entry point (`@thomasfosterau/components/entity-form`) with
  `@thomasfosterau/effect-forms-svelte` an OPTIONAL peer: a consumer that
  never imports this entry never installs the form library or `effect`.
  `effect` is an optional peer of this package for the same reason: the
  renderer imports its `Option`, `Predicate` and `Record` modules.

  **The store.** A `FormStore` over the definition's all-string input record
  (`EntityFormData`), validated by the mode's `createInput` / `updateInput`.
  Each entry is addressed by the focus `form.root.key(entry.key)`.

  **Seeding.** `definition`, `mode`, `initial` and `initialRows` configure the
  store ONCE, at mount: a form never changes entity or mode mid-flight, and an
  edit page's values must land in the SSR HTML. There is no `$effect`
  re-seeding, so a value typed before hydration is never wiped by a late seed.
  A create form whose command carries a client id gets one minted here, once
  per mount, so a retried submission stays idempotent, and another each time
  the form starts afresh.

  **Starting afresh.** A create form does so once a submission has been kept
  on the device, or accepted when `repeatable`: the store and rows go back to
  their seeds under a new client id, so a second press can't repeat the first
  submission, and widgets mount again, since one may hold state of its own.
  The other controls stay mounted, so focus stays put. The native
  `form.reset()` is never called: it would blank the date boxes. A kept update
  form keeps what was typed, as its new saved values.

  **Status.** The store's `sent` outcome shows above the buttons, in a status
  region that is always in the document: one that arrives with its text isn't
  announced. It clears as the next submission starts.

  **A failed submission without JavaScript.** `formState` is what the page's
  action handed back. Its values and errors are applied over the seed as the
  server's answer (`setServerState`), so they are in the SSR HTML, while
  `initial` stays what Discard returns to and what `dirty` compares with. A
  create form keeps the client id it posted, and a `rows` widget the list.

  **The widget contract.** A widget entry receives, in this order: its
  control's `id`, then its definition's `props()`, then the caller's
  `fieldProps[key]`, then the bridge — `name`, `value`, `onChange`, `errors`.
  The bridge is spread LAST, so nothing before it can sever the store binding.
  A `value` widget bridges a string field of the store; a `rows` widget
  bridges a row list held here and serialises it itself (its own hidden input).

  **Selects.** A select whose entry isn't `required` keeps its blank option
  selectable, so an edit can empty it.

  **Submission.** `enhance(form)` supplies the spreadable `<form>` attributes.
  It defaults to the store's own `form.props` (POST + its progressive
  enhancement); a SvelteKit app passes its `$app/forms`-backed `enhanceForm`,
  which this package cannot import.

  **Booleans.** A `text` entry over a boolean-kind field renders as a
  two-option `Select`, false first, posting the `"true"` / `"false"` the
  boolean adapter reads; a blank value shows (and posts) false. The option
  labels are `trueLabel` / `falseLabel`, overridable per key through
  `fieldProps[key]`.

  **Hidden fields.** A `hidden` entry posts its seeded value (`initial[key]`),
  or the `hiddenValues` prop's while it names the key, and has no control to
  show errors at, so its errors join the form-level ones. It never counts as
  an unsaved change.

  **Limits.** `definition.limitsFor(mode)` gives text fields their `minlength`
  / `maxlength` and `number` inputs their `min` / `max` / `step`.

  **Form-level messages.** The store's `formErrors` and the caller's
  `messages` (a failure the store never saw, such as a server action's
  `fail(500, { message })`) share one `FormErrors` block, store errors first.

  **Error summary.** `errorSummary` renders an `ErrorSummary` at the top of
  the form: every field's visible errors, in entry order, each linking to the
  control (`<idPrefix>-<key>`, the id of every scalar and select field; a
  widget links only if it puts the `id` it is given on its focusable part), and the
  form-level messages above them. It replaces the separate `FormErrors` block
  rather than nesting alerts in alerts. It takes focus only once the form has
  been submitted (or was posted, `isPosted`), and again on every further
  failed attempt.

  **Unsaved changes.** `saveBar` adds a `SaveBar` inside the form: it shows
  while the store has tainted fields (or a `rows` widget has been changed), Save is the form's own submit and Discard is the store's `reset()`
  plus the rows' seed, so nothing is duplicated. Pair it with
  `bind:dirty` and `createLeaveGuard({ dirty: () => dirty })` in the page to guard navigation.

  Accessibility: each control is labelled by its `FormField`, field errors are
  reached through `aria-describedby`, and root errors and `messages` are
  `FormErrors` alerts (one `role="alert"` each).

  Every string that is not the definition's own (labels, submit labels and
  option labels are its message thunks) is a prop with an English default.
-->
<script lang="ts">
  import type {
    FormDefinition,
    ScalarEntry,
    SelectEntry,
    WidgetEntry,
  } from '@thomasfosterau/effect-forms-svelte/EntityForm';
  import {
    createForm,
    type FormStore,
    type SentOutcome,
  } from '@thomasfosterau/effect-forms-svelte/FormStore';
  import type { ActionFormState } from '@thomasfosterau/effect-forms-svelte/kit/FormStateReaders';
  import * as Array from 'effect/Array';
  import * as Option from 'effect/Option';
  import * as Predicate from 'effect/Predicate';
  import * as Record from 'effect/Record';
  import * as Result from 'effect/Result';
  import * as Schema from 'effect/Schema';
  import type { ComponentProps, Snippet } from 'svelte';
  import type { HTMLFormAttributes } from 'svelte/elements';
  import DateInput from '../fields/DateInput.svelte';
  import type { FieldControl } from '../fields/field-types.ts';
  import FormField from '../fields/FormField.svelte';
  import Select from '../fields/Select.svelte';
  import TextInput from '../fields/TextInput.svelte';
  import { safeHref } from '../links/safe-href.ts';
  import Alert from '../ui/Alert.svelte';
  import Textarea from '../fields/Textarea.svelte';
  import FormActions from './FormActions.svelte';
  import ErrorSummary from './ErrorSummary.svelte';
  import { errorSummaryItems, fieldId } from './error-summary.ts';
  import FormErrors from './FormErrors.svelte';
  import SaveBar from './SaveBar.svelte';

  /** The store's data: the definition's all-string input, one value per entry key (absent until set). */
  type EntityFormData = Readonly<Record<string, string | undefined>>;
  /** The store `enhance` receives: validated by the mode's input schema, over {@link EntityFormData}. */
  type Store = FormStore<FormDefinition['createInput'], EntityFormData>;
  /** A widget entry's own props: its definition's `props()` shape (`WidgetOwnProps`), owned by the form library. */
  type WidgetProps = ReturnType<WidgetEntry['props']>;
  /** What the renderer bridges into a widget, spread after its own props. */
  type WidgetBridge =
    | {
        readonly name: string;
        readonly value: unknown[];
        readonly onChange: (next: unknown[]) => void;
        readonly errors: readonly string[];
      }
    | {
        readonly name: string;
        readonly value: string;
        readonly onChange: (next: string) => void;
        readonly errors: readonly string[];
      };

  interface Props extends Omit<HTMLFormAttributes, 'action' | 'method' | 'children'> {
    /** The form definition, from `defineEntityForm` or `defineForm`. */
    definition: FormDefinition;
    /** Which of the definition’s entry sets to render. */
    mode: 'create' | 'update';
    /** Where Cancel goes. Omitted renders no cancel link. */
    cancelHref?: string | undefined;
    /** A named action (`?/addItem`). Omitted posts to the page's default action. */
    action?: string | undefined;
    /**
     * All-string initial values: an edit page's current values, or a create page's pre-filled FK.
     * @defaultValue `{}`
     */
    initial?: Readonly<Record<string, string>> | undefined;
    /**
     * Initial rows per `rows` widget key (a contributor list's current credits).
     * @defaultValue `{}`
     */
    initialRows?: Readonly<Record<string, readonly unknown[]>> | undefined;
    /**
     * Values for hidden entries that change after mount, by key: the comment
     * being replied to. A change keeps what is typed, and a reset keeps the
     * value. A key left out again goes back to its value in `initial`.
     * @defaultValue `{}`
     */
    hiddenValues?: Readonly<Record<string, string>> | undefined;
    /**
     * What a failed action handed back, from the form library's
     * `formStateOf(form)`: the form renders the posted values and their errors.
     * Read once, at mount, so a submission without JavaScript keeps both; an
     * enhanced one updates the store itself.
     * @defaultValue `Option.none()`
     */
    formState?: Option.Option<ActionFormState> | undefined;
    /**
     * Render-time extra props per widget key (a picker's load-resolved
     * `options`). On a select entry, `options` (`{ value, label }[]`) replaces
     * the definition's.
     * @defaultValue `{}`
     */
    fieldProps?: Readonly<Record<string, Readonly<WidgetProps>>> | undefined;
    /**
     * The spreadable `<form>` attributes for this store.
     * @defaultValue the store's own `form.props`
     */
    enhance?: ((form: Store) => Store['props']) | undefined;
    /**
     * Start a create form afresh once the server accepts a submission and the
     * page stays (an answer or comment form): back to its initial values,
     * under a new client id. A submission kept on the device does this anyway.
     * @defaultValue `false`
     */
    repeatable?: boolean | undefined;
    /**
     * Prefix of every control's id (`<idPrefix>-<key>`), unique to each form by
     * default. Set it for a link or script that needs to know the ids.
     */
    idPrefix?: string | undefined;
    /**
     * The message above the buttons once a submission has gone through, until
     * the next one starts. It is given how: `'accepted'` by the server, or
     * `'kept'` on the device. Announced to screen readers.
     * @defaultValue `keptLabel` for a kept submission, and nothing for an accepted one
     */
    status?: Snippet<[outcome: SentOutcome]> | undefined;
    /**
     * The message for a submission kept on the device.
     * @defaultValue `'Saved on this device.'`
     */
    keptLabel?: string | undefined;
    /**
     * Text of the cancel link.
     * @defaultValue `'Cancel'`
     */
    cancelLabel?: string | undefined;
    /**
     * Submit button text while the form is submitting.
     * @defaultValue `'Saving…'`
     */
    pendingLabel?: string | undefined;
    /**
     * The true option of a boolean field; `fieldProps[key].trueLabel` overrides it per field.
     * @defaultValue `'Yes'`
     */
    trueLabel?: string | undefined;
    /**
     * The false option of a boolean field; `fieldProps[key].falseLabel` overrides it per field.
     * @defaultValue `'No'`
     */
    falseLabel?: string | undefined;
    /**
     * The empty option of a select entry.
     * @defaultValue `'Choose…'`
     */
    selectPlaceholder?: string | undefined;
    /**
     * Read out after a required field’s label.
     * @defaultValue `'(required)'` (from `FormField`)
     */
    requiredLabel?: string | undefined;
    /**
     * Form-level messages from outside the store — a server action's failure
     * message that carries no form state (`page.form?.message`, wrapped in an
     * array). Rendered in the same `FormErrors` block as the store's own root
     * errors, after them, one `role="alert"` each. The text is shown as given.
     */
    messages?: readonly string[] | undefined;
    /**
     * Show an `ErrorSummary` at the top of the form (a list of every field
     * error linking to its field, focused after a failed submission) in place
     * of the plain `FormErrors` block. Pass an object to change its copy.
     * @defaultValue `false`
     */
    errorSummary?:
      | boolean
      | {
          /** The summary's heading, `'There is a problem'` by default. */
          readonly title?: string | undefined;
          /** The `document.title` prefix while it shows, `'Error: '` by default; empty disables it. */
          readonly titlePrefix?: string | undefined;
        }
      | undefined;
    /**
     * Show a `SaveBar` while the form has unsaved changes.
     * @defaultValue `false`
     */
    saveBar?: boolean | undefined;
    /**
     * Whether the form has unsaved changes; output only, for `bind:dirty` into a leave guard.
     * @defaultValue `false`
     */
    dirty?: boolean | undefined;
    /** Props for the save bar (`position`, labels, `confirmDiscard`); the form owns `dirty`, `saving`, Save and Discard. */
    saveBarProps?:
      | Omit<ComponentProps<typeof SaveBar>, 'dirty' | 'form' | 'onSave' | 'onDiscard' | 'saving'>
      | undefined;
  }

  const uid = $props.id();
  let {
    definition,
    mode,
    cancelHref,
    action,
    initial = {},
    initialRows = {},
    hiddenValues = {},
    formState = Option.none(),
    fieldProps = {},
    enhance = (form) => form.props,
    repeatable = false,
    idPrefix = `entity-form-${uid}`,
    status,
    keptLabel = 'Saved on this device.',
    cancelLabel = 'Cancel',
    pendingLabel = 'Saving…',
    selectPlaceholder = 'Choose…',
    trueLabel = 'Yes',
    falseLabel = 'No',
    requiredLabel,
    messages,
    errorSummary = false,
    saveBar = false,
    dirty = $bindable(false),
    saveBarProps,
    class: className,
    ...rest
  }: Props = $props();

  /** Whether `fieldProps[key].options` are a select's. */
  const isSelectOptions = Schema.is(
    Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
  );

  /** Parse the JSON a `rows` widget posted its list as. */
  const decodeRows = Schema.decodeUnknownResult(
    Schema.fromJsonString(Schema.mutable(Schema.Array(Schema.Unknown))),
  );

  // Configure-once, at mount (see the header): these reads are deliberately
  // not reactive.
  // svelte-ignore state_referenced_locally
  const configured = { definition, mode, initial, initialRows, formState };
  const entries = configured.definition.entriesFor(configured.mode);
  const [shownEntries, hiddenEntries] = Array.partition(entries, (entry) =>
    Predicate.isTagged(entry, 'hidden') ? Result.fail(entry) : Result.succeed(entry),
  );
  const isCreate = configured.mode === 'create';

  const baseDefaults =
    configured.mode === 'create'
      ? configured.definition.createDefaults
      : configured.definition.updateDefaults;
  /** The values the failed submission posted, by field name; empty without one. */
  const posted: Readonly<Record<string, string>> = Option.match(configured.formState, {
    onNone: () => ({}),
    onSome: ({ data = {} }) => Record.filter(data, (_, key) => Record.has(baseDefaults, key)),
  });
  const hasClientId = isCreate && configured.definition.clientId;
  const clientId = hasClientId ? { id: posted['id'] || crypto.randomUUID() } : undefined;
  const seed = { ...baseDefaults, ...configured.initial };
  /** What the `hiddenValues` prop gives this mode's hidden entries. */
  const givenHidden = () =>
    Record.filter(hiddenValues, (_, key) => hiddenEntries.some((entry) => entry.key === key));
  const defaults = { ...seed, ...givenHidden(), ...clientId };

  const form: Store = createForm(
    {
      schema: isCreate ? configured.definition.createInput : configured.definition.updateInput,
      defaults,
    },
    { onSent: (outcome) => (isCreate ? settleCreate : settleUpdate)(outcome) },
  );
  if (Option.isSome(configured.formState)) {
    form.setServerState(
      { ...defaults, ...posted, ...givenHidden(), ...clientId },
      configured.formState.value.errors ?? {},
    );
  }
  const seedRows = (): Record<string, unknown[]> =>
    Record.fromEntries(
      entries
        .filter((entry) => Predicate.isTagged(entry, 'widget') && entry.bridge === 'rows')
        .map((entry) => [entry.key, [...(configured.initialRows[entry.key] ?? [])]]),
    );
  /** The lists the failed submission posted: each `rows` widget serialises its own as JSON. */
  const postedRows = Record.filterMap(seedRows(), (_, key) =>
    Result.flatMap(
      Result.fromNullishOr(posted[key], () => key),
      decodeRows,
    ),
  );

  // Every entry key is a key of the all-string input record, so its focus is
  // a total lens: an absent key reads as `undefined`, and a write sets it.
  const focus = (key: string) => form.root.key(key);
  const getField = (key: string): string => form.get(focus(key)) ?? '';
  const setField = (key: string, next: string): void => {
    form.set(focus(key), next);
  };
  const fieldErrors = (key: string): readonly string[] => form.visibleErrorsAt(focus(key));

  let rows: Record<string, unknown[]> = $state({ ...seedRows(), ...postedRows });
  let rowsChanged = $state(!Record.isEmptyRecord(postedRows));
  /** The rows Discard goes back to. */
  let savedRows = seedRows();
  /** Counts the times the form has started afresh, to mount its widgets again. */
  let round = $state(0);
  const isDirty = $derived(
    rowsChanged || shownEntries.some((entry) => form.taintedAt(focus(entry.key))),
  );
  $effect(() => {
    dirty = isDirty;
  });
  const discard = (): void => {
    form.reset();
    rows = Record.map(savedRows, (list) => [...list]);
    rowsChanged = false;
  };

  const startAfresh = (): void => {
    form.reset({
      ...seed,
      ...givenHidden(),
      ...(hasClientId && { id: crypto.randomUUID() }),
    });
    savedRows = seedRows();
    rows = seedRows();
    rowsChanged = false;
    round += 1;
  };
  /** Take what is typed as the saved values. */
  const adoptTyped = (): void => {
    form.reset(form.capture().data);
    savedRows = $state.snapshot(rows);
    rowsChanged = false;
  };
  const settleCreate = (outcome: SentOutcome): void => {
    if (outcome === 'kept' || repeatable) startAfresh();
  };
  const settleUpdate = (outcome: SentOutcome): void => {
    if (outcome === 'kept') adoptTyped();
  };

  // Read from the prop too, so the server's HTML and the first paint have it.
  const hiddenValue = (key: string): string => hiddenValues[key] ?? getField(key);

  /** The keys `hiddenValues` has named, which go back to their seeds once it doesn't. */
  let hiddenNamed: Readonly<Record<string, true>> = {};
  // The store holds what is posted and validated, so a hidden value the page
  // changes, or a reset takes back, is written to it.
  $effect(() => {
    const given = givenHidden();
    hiddenNamed = { ...hiddenNamed, ...Record.map(given, () => true as const) };
    Record.keys(hiddenNamed).forEach((key) => {
      const next = given[key] ?? seed[key] ?? '';
      if (getField(key) !== next) setField(key, next);
    });
  });

  const bridge = (entry: WidgetEntry): WidgetBridge =>
    entry.bridge === 'rows'
      ? {
          name: entry.key,
          value: rows[entry.key] ?? [],
          onChange: (next: unknown[]) => {
            rows[entry.key] = next;
            rowsChanged = true;
          },
          errors: fieldErrors(entry.key),
        }
      : {
          name: entry.key,
          value: getField(entry.key),
          onChange: (next: string) => setField(entry.key, next),
          errors: fieldErrors(entry.key),
        };

  const selectOptions = ({ key, options }: SelectEntry) => {
    const given = fieldProps[key]?.['options'];
    if (isSelectOptions(given)) return given;
    if (options.options !== undefined) return options.options();
    return (configured.definition.fieldFor(key).options ?? []).map((value) => ({
      value,
      label: options.optionLabels[value]?.() ?? value,
    }));
  };

  const isBoolean = (entry: ScalarEntry): boolean =>
    configured.definition.fieldFor(entry.key).kind === 'boolean';

  /** A per-key label override from `fieldProps`, when it is a string. */
  const fieldLabel = (key: string, prop: 'trueLabel' | 'falseLabel'): string | undefined => {
    const value = fieldProps[key]?.[prop];
    return Predicate.isString(value) ? value : undefined;
  };

  const booleanOptions = (entry: ScalarEntry) => [
    { value: 'false', label: fieldLabel(entry.key, 'falseLabel') ?? falseLabel },
    { value: 'true', label: fieldLabel(entry.key, 'trueLabel') ?? trueLabel },
  ];

  const inputMode = (entry: ScalarEntry): Option.Option<'numeric'> =>
    Option.orElse(Option.fromNullishOr(entry.options.inputmode), () =>
      configured.definition.fieldFor(entry.key).kind === 'number'
        ? Option.some('numeric')
        : Option.none(),
    );

  const limits = configured.definition.limitsFor(configured.mode);
  const lengths = (key: string) => {
    const { minlength, maxlength } = limits[key] ?? {};
    return { minlength, maxlength };
  };
  const range = (key: string) => {
    const { min, max, step } = limits[key] ?? {};
    return { min, max, step };
  };

  const showHiddenId = Record.has(baseDefaults, 'id');
  const submitLabel = $derived(
    mode === 'create' ? definition.submit.create() : definition.submit.update(),
  );
  const gated = $derived(
    entries.some(
      (entry) =>
        Predicate.isTagged(entry, 'widget') &&
        entry.options.gate === true &&
        getField(entry.key) === '',
    ),
  );
  // The form's own (non-field) messages, those of fields with no control, then
  // the caller's `messages` (a server fault with no form state).
  const rootErrors = $derived([
    ...form.formErrors,
    ...hiddenEntries.flatMap((entry) => fieldErrors(entry.key)),
    ...(messages ?? []),
  ]);
  const controlId = (key: string): string => fieldId(idPrefix, key);
  /** The outcome to show a message for. */
  const sentMessage = $derived(
    Option.getOrUndefined(
      Option.filter(form.sent, (outcome) => status !== undefined || outcome === 'kept'),
    ),
  );
  const summary = $derived(errorSummary === false ? undefined : errorSummary);
  const summaryItems = $derived(
    errorSummaryItems(
      Record.fromEntries(shownEntries.map((entry) => [entry.key, fieldErrors(entry.key)])),
      idPrefix,
    ),
  );
  const isRequired = (entry: SelectEntry | ScalarEntry): boolean => entry.options.required === true;
  // The `FormField` wrapper is the same for a select and a scalar entry.
  const fieldAttrs = (entry: SelectEntry | ScalarEntry) => ({
    id: controlId(entry.key),
    label: entry.options.label(),
    hint: entry.options.hint?.(),
    required: isRequired(entry),
    errors: fieldErrors(entry.key),
    requiredLabel,
  });
</script>

<!-- A scalar entry's control: a boolean select, a textarea, a date input or a text input. -->
{#snippet scalarInput(entry: ScalarEntry, control: FieldControl)}
  {#if isBoolean(entry)}
    <Select
      {...control}
      name={entry.key}
      options={booleanOptions(entry)}
      bind:value={
        () => (getField(entry.key) === 'true' ? 'true' : 'false'),
        (next: string) => setField(entry.key, next)
      }
    />
  {:else if entry.multiline}
    <Textarea
      {...control}
      {...lengths(entry.key)}
      name={entry.key}
      placeholder={entry.options.placeholder?.()}
      bind:value={() => getField(entry.key), (next: string) => setField(entry.key, next)}
    />
  {:else if entry.options.type === 'number'}
    <TextInput
      {...control}
      {...range(entry.key)}
      type="number"
      name={entry.key}
      placeholder={entry.options.placeholder?.()}
      bind:value={() => getField(entry.key), (next: string) => setField(entry.key, next)}
    />
  {:else if entry.options.type === 'date' || entry.options.type === 'datetime-local'}
    <DateInput
      {...control}
      type={entry.options.type}
      name={entry.key}
      bind:value={() => getField(entry.key), (next: string) => setField(entry.key, next)}
    />
  {:else}
    <TextInput
      {...control}
      {...lengths(entry.key)}
      name={entry.key}
      type={entry.options.type === 'url' ? 'url' : 'text'}
      inputmode={Option.getOrUndefined(inputMode(entry))}
      placeholder={entry.options.placeholder?.()}
      bind:value={() => getField(entry.key), (next: string) => setField(entry.key, next)}
    />
  {/if}
{/snippet}

<!-- What a submission kept on the device says, unless the page has its own `status`. -->
{#snippet kept()}
  <Alert tone="success" live="off">{keptLabel}</Alert>
{/snippet}

<form {...rest} {...enhance(form)} action={safeHref(action)} class={['space-y-4', className]}>
  {#if showHiddenId}
    <input type="hidden" name="id" value={getField('id')} />
  {/if}
  {#each hiddenEntries as entry (entry.key)}
    <input type="hidden" name={entry.key} value={hiddenValue(entry.key)} />
  {/each}

  {#if summary === undefined}
    <FormErrors messages={rootErrors} />
  {:else}
    <ErrorSummary
      errors={summaryItems}
      formErrors={rootErrors}
      autofocus={form.isSubmitted || form.isPosted}
      focusKey={form.isSubmitted && !form.submitting ? form.submissionAttempts : undefined}
      title={summary === true ? undefined : summary.title}
      titlePrefix={summary === true ? undefined : summary.titlePrefix}
    />
  {/if}

  {#each shownEntries as entry (entry.key)}
    {#if entry._tag === 'widget'}
      {#key round}
        <entry.component
          id={controlId(entry.key)}
          {...entry.props()}
          {...fieldProps[entry.key]}
          {...bridge(entry)}
        />
      {/key}
    {:else if entry._tag === 'select'}
      <FormField {...fieldAttrs(entry)}>
        {#snippet children(control)}
          <Select
            {...control}
            name={entry.key}
            options={selectOptions(entry)}
            placeholder={selectPlaceholder}
            clearable={!isRequired(entry)}
            bind:value={() => getField(entry.key), (next: string) => setField(entry.key, next)}
          />
        {/snippet}
      </FormField>
    {:else}
      <FormField {...fieldAttrs(entry)}>
        {#snippet children(control)}
          {@render scalarInput(entry, control)}
        {/snippet}
      </FormField>
    {/if}
  {/each}

  <!-- Out of the flow while empty, so it adds no gap. -->
  <div role="status" class={{ 'sr-only': sentMessage === undefined }}>
    {#if sentMessage !== undefined}
      {@render (status ?? kept)(sentMessage)}
    {/if}
  </div>

  <FormActions
    {submitLabel}
    {pendingLabel}
    pending={form.submitting}
    disabled={gated}
    {cancelHref}
    {cancelLabel}
  />

  {#if saveBar}
    <SaveBar {...saveBarProps} dirty={isDirty} saving={form.submitting} onDiscard={discard} />
  {/if}
</form>
