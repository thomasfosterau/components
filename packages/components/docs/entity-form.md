# EntityForm

Each component's props, defaults, snippets and ARIA contract are in its doc comments, so they show on hover in your editor and in the generated `.d.ts`; this guide covers what a doc comment cannot: how the family fits together, which component to choose, and worked examples.

`@thomasfosterau/components/entity-form`. The renderer for [`@thomasfosterau/effect-forms-svelte`](https://github.com/thomasfosterau/effect-forms)'s `defineEntityForm` and `defineForm` definitions. It is the only entry point that reaches Effect, so it is kept separate, and its form library and `effect` are optional peers. If you use it, install the form library at `^0.13.0` with its own required peers: `pnpm add @thomasfosterau/effect-forms-svelte @thomasfosterau/effect-ext effect`.

Field labels, submit labels and option labels come from the definition's own message thunks. Every other string is a prop.

**Which definition.** `defineEntityForm` takes a create and an update command, and gives back adapters to each. `defineForm` takes the all-string structs the form posts, for a form whose boxes aren't its command's fields: two boxes for one value, fields known only once the page has loaded, or commands that can't reach the browser. A component can call it with the fields it has just worked out.

**The widget bridge.** A `custom` or `rows` widget receives its control's `id`, then its definition's `props()`, then your `fieldProps[key]`, then `name` / `value` / `onChange` / `errors`, in that order. The bridge goes last, so nothing before it can sever the store binding. A `custom` widget bridges a string field of the store. A `rows` widget bridges a row list held by the renderer and serialises it itself. Its row list is renderer state, not a store array, so a rows widget adds a row by calling `onChange` with the longer list; it does not reach the store's array mutators. The form library types a widget's `props()` thunk and your `fieldProps[key]` as `WidgetOwnProps<Props>`: the component's own props, partial, without the four bridge keys. A `gate: true` widget disables submit while its value is empty. A create form whose command carries a client id gets a `crypto.randomUUID()` minted once per mount, so a retried submission stays idempotent.

**Hints, types and limits.** An entry's `hint` shows under its control and describes it. `type: 'number'` draws a number input, and `type: 'datetime-local'` a date with a time of day. That one holds and posts a local time with no offset, so the definition turns it into an instant in `adaptOverrides`. `minlength`, `maxlength`, `min`, `max` and `step` come from the command struct's own checks.

**Select options.** `f.select` takes `optionLabels` for an enum field, or `options: () => [{ value, label }]` for any field. Options from a page's load go in `fieldProps[key].options`, which replaces either. Include the stored value, or the select can't show it. A select that isn't `required` can be set back to its blank option, which posts an empty string.

**Hidden fields.** `f.hidden('blogId')` posts a value the reader does not choose, such as the parent a route fixes. Seed it through `initial`. It has no control, so its errors show with the form-level ones. For one that changes after the form is on the page, such as the comment being replied to, pass `hiddenValues={{ parentId }}`. What is typed stays, a reset keeps the value, and a key you leave out again goes back to its value in `initial`.

**Boolean fields.** Declare a boolean-kind field with `f.text` and the renderer draws a two-option `Select`, No then Yes, posting the `"false"` / `"true"` strings the form library's boolean adapter reads. A blank value shows and posts No. `trueLabel` and `falseLabel` set the option text for every boolean field, and `fieldProps[key].trueLabel` / `.falseLabel` for one (`'Registered'` / `'Not registered'`). No `BooleanSelectField` widget is needed.

**Error summary.** `errorSummary` renders an `ErrorSummary` at the top of the form in place of the plain form-level `FormErrors` block: the form-level messages, then a link per visible field error, each to the control. It takes focus after a failed submission or a posted failure (the store's `isSubmitted` / `isPosted`), never while the reader is still typing. Pass `{ title, titlePrefix }` instead of `true` to change its copy. A custom widget links only if it puts the `id` it is given on its focusable part.

**Control ids.** Each control's id is `<idPrefix>-<key>`. The prefix is unique to the form by default, so two forms on one page don't share an id. Set `idPrefix` for a link or script that needs to know it.

**The store.** `enhance` receives the form's `FormStore`, over the definition's all-string input record (`Readonly<Record<string, string | undefined>>`, one value per entry key), validated by the mode's `createInput` / `updateInput`. Read it through a focus, as the renderer does: `form.get(form.root.key('title'))`, `form.errorsAt(form.root.key('title'))`, and `form.formErrors` for the form-level messages.

**SvelteKit.** This package cannot import `$app/forms`, so pass the form library's `enhanceForm` from `@thomasfosterau/effect-forms-svelte/kit/Enhance` (the `$app/forms`-backed spreadable attributes):

```svelte
<script lang="ts">
  import { EntityForm } from '@thomasfosterau/components/entity-form';
  import { enhanceForm } from '@thomasfosterau/effect-forms-svelte/kit/Enhance';
  import { formStateOf } from '@thomasfosterau/effect-forms-svelte/kit/FormStateReaders';
  import { bookForm } from '$lib/entity-forms/book';

  let { data, form } = $props();
</script>

<EntityForm
  definition={bookForm}
  mode="update"
  initial={data.initial}
  formState={formStateOf(form)}
  cancelHref={`/books/${data.id}`}
  enhance={enhanceForm}
/>
```

**Without JavaScript.** `formState` takes what the action handed back, read with the form library's `formStateOf`. The page the server renders after a failed submission then shows the posted values and every error. A posted blank stays blank, a create form keeps the client id it posted, and a `rows` widget keeps its list. `initial` is still what Discard returns to, so pass the saved values there as usual. It is read once, at mount: an enhanced submission updates the store itself.

**Working offline.** Give the form library's `enhanceForm` a `keep` option, and a submission made offline, or one that gets no answer, goes to your `store` instead:

```svelte
<EntityForm
  definition={taskForm}
  mode="create"
  enhance={(form) => enhanceForm(form, { keep: { store: (data) => outbox.add('task', data) } })}
  keptLabel="Saved on this device. It will be sent when you're back online."
/>
```

`store` resolves to `Option.none()` once it has the submission, or to a form state whose errors show as the server's would. A page rendered from the device adds `when: () => true`. The form then shows `keptLabel` above the buttons, in a status region, until the next submission starts. A create form starts afresh under a new client id, so a second press can't repeat the first submission. An update form keeps what was typed, and no longer counts it as unsaved. For a message of your own, or one for an accepted submission too, pass the `status` snippet, which is given `'kept'` or `'accepted'`.

**Repeatable forms.** `repeatable` starts a create form afresh once the server accepts a submission and the page stays, as an answer or comment form does. The fields go back to `initial`, date boxes included, the rows to `initialRows`, and a new client id is minted. Widgets mount again.

**Unsaved changes.** `saveBar` adds a `SaveBar` inside the form, shown while the store has tainted fields or a `rows` widget has been changed. Save is the form's own submit and Discard is the store's `reset()` (plus the rows' seed). `saveBarProps` passes `position`, labels and `confirmDiscard` through, and `bind:dirty` exposes the state for `createLeaveGuard({ dirty: () => dirty })`; see [Fields](fields.md#unsaved-changes-savebar-and-the-leave-guard).
