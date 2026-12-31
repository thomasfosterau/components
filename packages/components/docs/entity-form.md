# EntityForm

Each component's props, defaults, snippets and ARIA contract are in its doc comments, so they show on hover in your editor and in the generated `.d.ts`; this guide covers what a doc comment cannot: how the family fits together, which component to choose, and worked examples.

`@thomasfosterau/components/entity-form`. The renderer for [`@thomasfosterau/effect-forms-svelte`](https://github.com/thomasfosterau/effect-forms)'s `defineEntityForm` definitions. It is the only entry point that reaches Effect, so it is kept separate, and its form library and `effect` are optional peers. If you use it, install the form library at `^0.12.0` with its own required peers: `pnpm add @thomasfosterau/effect-forms-svelte @thomasfosterau/effect-ext effect`.

Field labels, submit labels and option labels come from the definition's own message thunks. Every other string is a prop.

**The widget bridge.** A `custom` or `rows` widget receives its definition's `props()`, then your `fieldProps[key]`, then `name` / `value` / `onChange` / `errors`, in that order. The bridge goes last, so neither of the first two can sever the store binding. A `custom` widget bridges a string field of the store. A `rows` widget bridges a row list held by the renderer and serialises it itself. Its row list is renderer state, not a store array, so a rows widget adds a row by calling `onChange` with the longer list; it does not reach the store's array mutators. The form library types a widget's `props()` thunk and your `fieldProps[key]` as `WidgetOwnProps<Props>`: the component's own props, partial, without the four bridge keys. A `gate: true` widget disables submit while its value is empty. A create form whose command carries a client id gets a `crypto.randomUUID()` minted once per mount, so a retried submission stays idempotent.

**Hints, types and limits.** An entry's `hint` shows under its control and describes it. `type: 'number'` draws a number input, and `type: 'datetime-local'` a date with a time of day. That one holds and posts a local time with no offset, so the definition turns it into an instant in `adaptOverrides`. `minlength`, `maxlength`, `min`, `max` and `step` come from the command struct's own checks.

**Hidden fields.** `f.hidden('blogId')` posts a value the reader does not choose, such as the parent a route fixes. Seed it through `initial`. It has no control, so its errors show with the form-level ones.

**Boolean fields.** Declare a boolean-kind field with `f.text` and the renderer draws a two-option `Select`, No then Yes, posting the `"false"` / `"true"` strings the form library's boolean adapter reads. A blank value shows and posts No. `trueLabel` and `falseLabel` set the option text for every boolean field, and `fieldProps[key].trueLabel` / `.falseLabel` for one (`'Registered'` / `'Not registered'`). No `BooleanSelectField` widget is needed.

**Error summary.** `errorSummary` renders an `ErrorSummary` at the top of the form in place of the plain form-level `FormErrors` block: the form-level messages, then a link per visible field error, each to the control (`entity-form-<key>`). It takes focus after a failed submission or a posted failure (the store's `isSubmitted` / `isPosted`), never while the reader is still typing. Pass `{ title, titlePrefix }` instead of `true` to change its copy. A custom widget links only if it puts `entity-form-<key>` on its focusable part.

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

**Unsaved changes.** `saveBar` adds a `SaveBar` inside the form, shown while the store has tainted fields or a `rows` widget has been changed. Save is the form's own submit and Discard is the store's `reset()` (plus the rows' seed). `saveBarProps` passes `position`, labels and `confirmDiscard` through, and `bind:dirty` exposes the state for `createLeaveGuard({ dirty: () => dirty })`; see [Fields](fields.md#unsaved-changes-savebar-and-the-leave-guard).
