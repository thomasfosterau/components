import { userEvent } from 'vite-plus/test/browser';
import { describe, expect, it } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import * as Option from 'effect/Option';
import type { FormDefinition } from '@thomasfosterau/effect-forms-svelte/EntityForm';
import type { FormStore } from '@thomasfosterau/effect-forms-svelte/FormStore';
import EntityForm from '../../src/lib/forms/EntityForm.svelte';
import {
  commentForm,
  entryForm,
  flagForm,
  placeForm,
  thingForm,
} from './fixtures/entity-form-definitions.ts';

/**
 * The store `EntityForm` hands its `enhance` prop: validated by the mode's
 * input schema, over the all-string input record. Spelled out because the
 * type-aware lint cannot read the `.svelte` component's own types.
 */
type Store = FormStore<FormDefinition['createInput'], Readonly<Record<string, string | undefined>>>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const hiddenId = (container: HTMLElement): string | null =>
  container.querySelector<HTMLInputElement>('input[type="hidden"][name="id"]')?.value ?? null;

describe('create mode', () => {
  it('renders every create entry in declaration order, labelled by its message thunk', async () => {
    const screen = await render(EntityForm, { definition: thingForm, mode: 'create' });
    const names = Array.from(screen.container.querySelectorAll('[name]'), (el) =>
      el.getAttribute('name'),
    ).filter((name) => name !== 'id');
    expect(names).toEqual([
      'title',
      'parentId',
      'note',
      'summary',
      'published',
      'pages',
      'status',
      'rows',
    ]);
    await expect.element(screen.getByRole('textbox', { name: /Title/ })).toBeRequired();
    await expect
      .element(screen.getByRole('textbox', { name: 'Note' }))
      .toHaveAttribute('placeholder', 'Anything else');
  });

  it('mints a client id once per mount', async () => {
    const screen = await render(EntityForm, { definition: thingForm, mode: 'create' });
    expect(hiddenId(screen.container)).toMatch(UUID);
  });

  it('picks the control from the entry: textarea, date, numeric text, select', async () => {
    const screen = await render(EntityForm, { definition: thingForm, mode: 'create' });
    const { container } = screen;
    expect(container.querySelector('textarea[name="summary"]')).not.toBeNull();
    expect(container.querySelector('input[name="published"]')).toHaveAttribute('type', 'date');
    expect(container.querySelector('input[name="pages"]')).toHaveAttribute('inputmode', 'numeric');
    const status = screen.getByRole('combobox', { name: /Status/ });
    await expect.element(status).toBeInTheDocument();
    const options = Array.from(container.querySelectorAll('select[name="status"] option'), (o) =>
      o.textContent?.trim(),
    );
    expect(options).toEqual(['Choose…', 'Draft', 'Published']);
  });

  it('seeds a create form from initial (a pre-filled FK)', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      initial: { parentId: 'b' },
    });
    await expect.element(screen.getByRole('combobox', { name: 'Parent' })).toHaveValue('b');
  });

  it('gates submit while a gated widget is empty, and ungates when it is filled', async () => {
    const screen = await render(EntityForm, { definition: thingForm, mode: 'create' });
    const submit = screen.getByRole('button', { name: 'Create thing' });
    await expect.element(submit).toBeDisabled();
    await screen.getByRole('combobox', { name: 'Parent' }).selectOptions('a');
    await expect.element(submit).toBeEnabled();
  });

  it('bridges a rows widget to row state held by the renderer', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      initialRows: { rows: [{ agentId: 'a', orderingPosition: 0 }] },
    });
    await expect.element(screen.getByText('1 rows')).toBeInTheDocument();
    await screen.getByRole('button', { name: 'Add row' }).click();
    await expect.element(screen.getByText('2 rows')).toBeInTheDocument();
  });

  it('spreads fieldProps into a widget, but never over the bridge', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      initial: { parentId: 'a' },
      fieldProps: { parentId: { hint: 'Pick one', name: 'hijacked', value: 'b' } },
    });
    await expect.element(screen.getByText('Pick one')).toBeInTheDocument();
    const picker = screen.getByRole('combobox', { name: 'Parent' });
    await expect.element(picker).toHaveAttribute('name', 'parentId');
    await expect.element(picker).toHaveValue('a');
  });
});

describe('update mode', () => {
  const id = '0b54f5a1-6f2d-4f4e-9a0f-2f63c1f6a111';

  it('seeds every field from initial before first render, and posts the id', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'update',
      initial: { id, title: 'Existing', parentId: 'a', status: 'published' },
    });
    await expect.element(screen.getByRole('textbox', { name: /Title/ })).toHaveValue('Existing');
    await expect.element(screen.getByRole('combobox', { name: /Status/ })).toHaveValue('published');
    expect(hiddenId(screen.container)).toBe(id);
    await expect.element(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });
});

describe('formState', () => {
  const id = '0b54f5a1-6f2d-4f4e-9a0f-2f63c1f6a111';

  it('renders what a failed action handed back: its values, blanks included, and errors', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'update',
      initial: { id, title: 'Saved', note: 'Saved note', summary: 'Saved summary' },
      formState: Option.some({
        data: { id, title: 'Typed', note: '', unknown: 'x' },
        errors: { _errors: ['Not saved.'], title: { _errors: ['Already taken'] } },
      }),
    });
    const title = screen.getByRole('textbox', { name: /Title/ });
    await expect.element(title).toHaveValue('Typed');
    await expect.element(title).toHaveAccessibleDescription('Already taken');
    await expect.element(title).toHaveAttribute('aria-invalid', 'true');
    await expect.element(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('');
    // A field the action did not hand back keeps its initial value.
    await expect
      .element(screen.getByRole('textbox', { name: 'Summary' }))
      .toHaveValue('Saved summary');
    await expect.element(screen.getByText('Not saved.')).toBeInTheDocument();
  });

  it('keeps the client id a failed create posted', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      formState: Option.some({ data: { id }, errors: {} }),
    });
    expect(hiddenId(screen.container)).toBe(id);
  });

  it('counts as unsaved changes, which Discard takes back to the saved values', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'update',
      initial: { id, title: 'Saved' },
      initialRows: { rows: [{ agentId: 'a' }] },
      formState: Option.some({
        data: { id, title: 'Typed', rows: '[{"agentId":"a"},{"agentId":"b"}]' },
      }),
      saveBar: true,
      saveBarProps: { confirmDiscard: false },
    });
    await expect.element(screen.getByText('2 rows')).toBeInTheDocument();
    await screen.getByRole('button', { name: 'Discard' }).click();
    await expect.element(screen.getByRole('textbox', { name: /Title/ })).toHaveValue('Saved');
    await expect.element(screen.getByText('1 rows')).toBeInTheDocument();
    await expect.element(screen.getByRole('region')).not.toBeInTheDocument();
  });

  it('falls back to the initial rows when the posted list is not one', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      initialRows: { rows: [{ agentId: 'a' }] },
      formState: Option.some({ data: { rows: 'nope' } }),
    });
    await expect.element(screen.getByText('1 rows')).toBeInTheDocument();
  });
});

describe('the form element', () => {
  it('posts, to a named action when given', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      action: '?/addItem',
    });
    const form = screen.container.querySelector('form');
    expect(form?.getAttribute('method')).toBe('post');
    expect(form?.getAttribute('action')).toBe('?/addItem');
  });

  it("takes the caller's enhance for the form attributes", async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      enhance: () => ({ method: 'post', 'data-enhanced': 'kit' }),
    });
    expect(screen.container.querySelector('form')?.getAttribute('data-enhanced')).toBe('kit');
  });

  it('renders a cancel link with its label as a prop', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      cancelHref: '/things',
      cancelLabel: 'Cancelar',
    });
    await expect
      .element(screen.getByRole('link', { name: 'Cancelar' }))
      .toHaveAttribute('href', '/things');
  });
});

describe('form-level messages', () => {
  it('renders no alert when there is nothing to say', async () => {
    const screen = await render(EntityForm, { definition: thingForm, mode: 'create' });
    expect(screen.getByRole('alert').elements()).toHaveLength(0);
  });

  it("renders the caller's messages as one alert each, in order, before the fields", async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      messages: ['The server could not save this.', 'Try again in a minute.'],
    });
    const alerts = screen.getByRole('alert').elements();
    expect(alerts.map((alert) => alert.textContent?.trim())).toEqual([
      'The server could not save this.',
      'Try again in a minute.',
    ]);
    // A failed submit is announced where the reader starts reading the form.
    const firstField = screen.container.querySelector('[name="title"]');
    expect(firstField).not.toBeNull();
    for (const alert of alerts) {
      expect(alert.compareDocumentPosition(firstField!) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }
  });
});

describe('errorSummary', () => {
  it('renders no summary unless asked, and the plain FormErrors block instead', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      messages: ['The server fell over.'],
    });
    expect(screen.getByRole('heading', { name: 'There is a problem' }).elements()).toHaveLength(0);
    await expect.element(screen.getByText('The server fell over.')).toBeInTheDocument();
  });

  it('lists a posted failure as links to the fields, in entry order, and focuses itself', async () => {
    let store: Store | undefined;
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      initial: { parentId: 'a' },
      errorSummary: true,
      enhance: (form) => {
        store = form;
        return form.props;
      },
    });
    const summary = screen.getByRole('alert', { name: 'There is a problem' });
    expect(summary.elements()).toHaveLength(0);

    // What a SvelteKit action's `fail()` repopulates the store with.
    store?.setServerState(
      { title: '', parentId: 'a', status: '' },
      {
        _errors: ['The server fell over.'],
        status: { _errors: ['Choose a status'] },
        title: { _errors: ['Enter a title'] },
      },
    );

    await expect.element(summary.getByText('The server fell over.')).toBeInTheDocument();
    const links = summary.getByRole('link').elements();
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Enter a title',
      'Choose a status',
    ]);
    await expect.element(summary).toHaveFocus();
    await summary.getByRole('link', { name: 'Enter a title' }).click();
    await expect.element(screen.getByRole('textbox', { name: /Title/ })).toHaveFocus();
  });

  it('takes its copy from the option', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      errorSummary: { title: 'Fix these', titlePrefix: '' },
      messages: ['Nope'],
    });
    await expect.element(screen.getByRole('alert', { name: 'Fix these' })).toBeInTheDocument();
  });
});

describe('saveBar', () => {
  it('renders no bar unless asked', async () => {
    const screen = await render(EntityForm, { definition: thingForm, mode: 'create' });
    await userEvent.type(screen.getByRole('textbox', { name: /Title/ }), 'x');
    await expect.poll(() => screen.getByRole('region').elements()).toHaveLength(0);
  });

  it('shows the bar after a field edit, and Discard resets the form', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      saveBar: true,
    });
    expect(screen.getByRole('region').elements()).toHaveLength(0);

    const title = screen.getByRole('textbox', { name: /Title/ });
    await userEvent.type(title, 'Roses');
    const bar = screen.getByRole('region', { name: 'Unsaved changes' });
    await expect.element(bar).toBeInTheDocument();

    await userEvent.click(bar.getByRole('button', { name: 'Discard' }));
    await userEvent.click(screen.getByRole('alertdialog').getByRole('button', { name: 'Discard' }));
    await expect.element(title).toHaveValue('');
    await expect.element(screen.getByRole('region')).not.toBeInTheDocument();
  });

  it('reports dirty through bind:dirty-style props and takes saveBarProps', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      saveBar: true,
      saveBarProps: { message: 'Not saved yet', position: 'top' },
    });
    await userEvent.type(screen.getByRole('textbox', { name: /Title/ }), 'x');
    await expect
      .element(screen.getByRole('region', { name: 'Not saved yet' }))
      .toHaveClass('top-0');
  });
});

const optionTexts = (select: Element | null): (string | undefined)[] =>
  Array.from(select?.querySelectorAll('option') ?? [], (o) => o.textContent?.trim());

describe('boolean fields', () => {
  it('renders a boolean-kind text entry as a labelled No / Yes select that blank seeds to No', async () => {
    const screen = await render(EntityForm, { definition: flagForm, mode: 'create' });
    const pinned = screen.getByRole('combobox', { name: /Pinned/ });
    await expect.element(pinned).toHaveValue('false');
    expect(optionTexts(pinned.element())).toEqual(['No', 'Yes']);
  });

  it('seeds from initial and posts the chosen literal', async () => {
    const screen = await render(EntityForm, {
      definition: flagForm,
      mode: 'update',
      initial: { id: '6f1d0c1e-2a3b-4c5d-8e9f-0a1b2c3d4e5f', name: 'A', isPinned: 'true' },
    });
    const pinned = screen.getByRole('combobox', { name: /Pinned/ });
    await expect.element(pinned).toHaveValue('true');
    await userEvent.selectOptions(pinned, 'false');
    const form = screen.container.querySelector('form');
    expect(form === null ? null : new FormData(form).get('isPinned')).toBe('false');
  });

  it('takes its option labels from props, and per field from fieldProps', async () => {
    const screen = await render(EntityForm, {
      definition: flagForm,
      mode: 'create',
      trueLabel: 'Sí',
      falseLabel: 'No',
      fieldProps: { isDraft: { trueLabel: 'Draft', falseLabel: 'Published' } },
    });
    expect(optionTexts(screen.getByRole('combobox', { name: /Pinned/ }).element())).toEqual([
      'No',
      'Sí',
    ]);
    expect(optionTexts(screen.getByRole('combobox', { name: 'Draft' }).element())).toEqual([
      'Published',
      'Draft',
    ]);
  });
});

describe('hints, native types and limits', () => {
  it('describes each control by its hint and gives it its limits', async () => {
    const screen = await render(EntityForm, { definition: placeForm, mode: 'create' });
    const name = screen.getByRole('textbox', { name: /Name/ });
    await expect.element(name).toHaveAccessibleDescription('As on the map');
    await expect.element(name).toHaveAttribute('maxlength', '80');
    await expect
      .element(screen.getByRole('combobox', { name: 'Status' }))
      .toHaveAccessibleDescription('Drafts stay private');
    const latitude = screen.getByRole('spinbutton', { name: 'Latitude' });
    await expect.element(latitude).toHaveAttribute('min', '-90');
    await expect.element(latitude).toHaveAttribute('step', 'any');
    await expect.element(screen.getByLabelText('Opened')).toHaveAttribute('type', 'datetime-local');
  });

  it('posts a number as typed', async () => {
    const screen = await render(EntityForm, { definition: placeForm, mode: 'create' });
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Latitude' }), '-1.05');
    const form = screen.container.querySelector('form');
    expect(form === null ? null : new FormData(form).get('latitude')).toBe('-1.05');
  });
});

describe('hidden fields', () => {
  it('posts the seeded value and shows its errors with the form-level ones', async () => {
    const screen = await render(EntityForm, {
      definition: placeForm,
      mode: 'create',
      initial: { blogId: 'b' },
      errorSummary: true,
      formState: Option.some({ errors: { blogId: { _errors: ['No such blog'] } } }),
    });
    const form = screen.container.querySelector('form');
    expect(form === null ? null : new FormData(form).get('blogId')).toBe('b');
    await expect.element(screen.getByRole('alert')).toHaveTextContent('No such blog');
    expect(screen.getByRole('link').elements()).toHaveLength(0);
  });
});

/** What the browser would post, by field name. */
const postedBy = (container: HTMLElement): Record<string, unknown> => {
  const form = container.querySelector('form');
  return form === null ? {} : Object.fromEntries(new FormData(form));
};

/** An `enhance` that hands the test the store, as an app's `enhanceForm` receives it. */
const capturing = () => {
  const captured: { store?: Store } = {};
  return {
    enhance: (form: Store) => {
      captured.store = form;
      return form.props;
    },
    markSent: (outcome: 'accepted' | 'kept') => captured.store?.markSent(outcome),
  };
};

describe('select options at render time', () => {
  it("takes the entry's, and fieldProps over those or a schema's own", async () => {
    const screen = await render(EntityForm, { definition: entryForm, mode: 'create' });
    const unit = screen.getByRole('combobox', { name: 'Unit' });
    expect(optionTexts(unit.element())).toEqual(['Choose…', 'Centimetres']);
    await screen.rerender({
      fieldProps: { unit: { options: [{ value: 'in', label: 'Inches' }] } },
    });
    expect(optionTexts(unit.element())).toEqual(['Choose…', 'Inches']);
    await userEvent.selectOptions(unit, 'in');
    expect(postedBy(screen.container)).toMatchObject({ unit: 'in' });
  });
});

/** A select's blank option. */
const blankOption = (select: HTMLElement | SVGElement) =>
  select.querySelector<HTMLOptionElement>('option[value=""]');

describe('clearing a select', () => {
  it('empties an optional one, and never a required one', async () => {
    const screen = await render(EntityForm, {
      definition: entryForm,
      mode: 'update',
      initial: { unit: 'cm', kind: 'watering' },
    });
    const unit = screen.getByRole('combobox', { name: 'Unit' });
    await userEvent.selectOptions(unit, 'Choose…');
    expect(postedBy(screen.container)).toMatchObject({ unit: '' });
    expect(blankOption(screen.getByRole('combobox', { name: /Kind/ }).element())?.disabled).toBe(
      true,
    );
  });
});

describe('a submission that has gone through', () => {
  const id = '0b54f5a1-6f2d-4f4e-9a0f-2f63c1f6a111';

  it('starts a kept create form afresh, so a second entry has an id of its own', async () => {
    const { enhance, markSent } = capturing();
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      initial: { parentId: 'a', published: '2026-12-31' },
      initialRows: { rows: [{ agentId: 'a' }] },
      enhance,
    });
    const title = screen.getByRole('textbox', { name: /Title/ });
    const date = screen.getByLabelText('Published', { exact: true });
    await userEvent.type(title, 'Roses');
    await userEvent.fill(date, '2026-01-02');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Parent' }), 'b');
    await screen.getByRole('button', { name: 'Add row' }).click();
    const first = hiddenId(screen.container);

    markSent('kept');
    await expect.element(title).toHaveValue('');
    // A date box goes back to its seed, not blank.
    await expect.element(date).toHaveValue('2026-12-31');
    await expect.element(screen.getByRole('combobox', { name: 'Parent' })).toHaveValue('a');
    await expect.element(screen.getByText('1 rows')).toBeInTheDocument();
    const second = hiddenId(screen.container);
    expect(second).toMatch(UUID);
    expect(second).not.toBe(first);

    markSent('kept');
    await expect.poll(() => hiddenId(screen.container)).not.toBe(second);
    expect(hiddenId(screen.container)).not.toBe(first);
  });

  it('announces a kept submission until the next one starts', async () => {
    const { enhance, markSent } = capturing();
    const screen = await render(EntityForm, {
      definition: entryForm,
      mode: 'create',
      enhance,
      keptLabel: 'Saved here',
    });
    // In the document before it says anything, or it wouldn't be announced.
    const status = screen.getByRole('status');
    await expect.element(status).toBeEmptyDOMElement();
    markSent('kept');
    await expect.element(status).toHaveTextContent('Saved here');
    markSent('accepted');
    await expect.element(status).toBeEmptyDOMElement();
  });

  it('keeps what an update form holds, as its saved values', async () => {
    const { enhance, markSent } = capturing();
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'update',
      initial: { id, title: 'Old', parentId: 'a', status: 'draft' },
      saveBar: true,
      saveBarProps: { confirmDiscard: false },
      enhance,
    });
    const title = screen.getByRole('textbox', { name: /Title/ });
    await userEvent.fill(title, 'New');
    await screen.getByRole('button', { name: 'Add row' }).click();
    const bar = screen.getByRole('region', { name: 'Unsaved changes' });
    await expect.element(bar).toBeInTheDocument();

    markSent('kept');
    await expect.element(bar).not.toBeInTheDocument();
    await expect.element(title).toHaveValue('New');
    expect(hiddenId(screen.container)).toBe(id);

    await userEvent.fill(title, 'Newer');
    await screen.getByRole('button', { name: 'Add row' }).click();
    await bar.getByRole('button', { name: 'Discard' }).click();
    await expect.element(title).toHaveValue('New');
    await expect.element(screen.getByText('1 rows')).toBeInTheDocument();
  });

  it('clears an accepted create form only when it is repeatable, without moving focus', async () => {
    const { enhance, markSent } = capturing();
    const screen = await render(EntityForm, { definition: commentForm, mode: 'create', enhance });
    const body = screen.getByRole('textbox', { name: 'Comment' });
    await userEvent.type(body, 'Lovely');
    const first = hiddenId(screen.container);
    markSent('accepted');
    await expect.element(body).toHaveValue('Lovely');
    expect(hiddenId(screen.container)).toBe(first);

    await screen.rerender({ repeatable: true });
    markSent('accepted');
    await expect.element(body).toHaveValue('');
    await expect.element(body).toHaveFocus();
    expect(hiddenId(screen.container)).not.toBe(first);
  });
});

describe('hiddenValues', () => {
  it('changes a hidden value while keeping what is typed, and outlives a reset', async () => {
    const { enhance, markSent } = capturing();
    const screen = await render(EntityForm, {
      definition: commentForm,
      mode: 'create',
      initial: { parentId: 'thread' },
      repeatable: true,
      saveBar: true,
      enhance,
    });
    const body = screen.getByRole('textbox', { name: 'Comment' });
    expect(postedBy(screen.container)).toMatchObject({ parentId: 'thread' });

    await screen.rerender({ hiddenValues: { parentId: 'comment-1', body: 'ignored' } });
    // The user didn't change it, so there is nothing of theirs to save.
    expect(screen.getByRole('region').elements()).toHaveLength(0);
    await userEvent.type(body, 'Agreed');
    expect(postedBy(screen.container)).toMatchObject({ parentId: 'comment-1', body: 'Agreed' });

    markSent('accepted');
    await expect.element(body).toHaveValue('');
    expect(postedBy(screen.container)).toMatchObject({ parentId: 'comment-1' });

    await userEvent.type(body, 'Hm');
    await screen.rerender({ hiddenValues: {} });
    expect(postedBy(screen.container)).toMatchObject({ parentId: 'thread', body: 'Hm' });
  });
});

describe('two forms on one page', () => {
  it('labels and links each to its own controls', async () => {
    const failed = Option.some({ errors: { body: { _errors: ['Say something'] } } });
    const props = { definition: commentForm, mode: 'create', errorSummary: true } as const;
    const answer = await render(EntityForm, { ...props, 'aria-label': 'Answer' });
    const comment = await render(EntityForm, {
      ...props,
      'aria-label': 'Comment form',
      formState: failed,
    });
    const boxes = document.querySelectorAll('textarea');
    expect(boxes).toHaveLength(2);
    expect(boxes[0]?.id).not.toBe(boxes[1]?.id);
    const second = comment.container.querySelector('textarea');
    await comment.getByRole('link', { name: 'Say something' }).click();
    expect(document.activeElement).toBe(second);
    expect(answer.container.querySelector('label')?.htmlFor).toBe(
      answer.container.querySelector('textarea')?.id,
    );
  });

  it('takes a prefix the page chooses, and gives a widget its id', async () => {
    const screen = await render(EntityForm, {
      definition: thingForm,
      mode: 'create',
      idPrefix: 'thing',
    });
    await expect
      .element(screen.getByRole('textbox', { name: /Title/ }))
      .toHaveAttribute('id', 'thing-title');
    await expect
      .element(screen.getByRole('combobox', { name: 'Parent' }))
      .toHaveAttribute('id', 'thing-parentId');
  });
});
