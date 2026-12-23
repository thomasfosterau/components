import { makeTransforms } from '@thomasfosterau/components-import';
import * as Schema from 'effect/Schema';
import type { ComponentProps } from 'svelte';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import ImportFieldMap from '../../src/svelte/ImportFieldMap.svelte';
import { contactTarget, peopleRegion, personTarget, regionOf } from './fixtures.ts';

const table = regionOf(
  'Name,E-mail,Plan,Notes\nAda Lovelace,ada@example.com,pro,first\nLin,lin@example.com,free,\n',
);

test('pre-fills each field from the headers, with a sample, and lists the unused columns', async () => {
  const screen = await render(ImportFieldMap, {
    props: {
      target: contactTarget,
      table,
      read: { headerRow: 0, skipRows: 0 },
    },
  });

  const name = screen.getByRole('combobox', { name: /^Full name/u });
  await expect.element(name).toHaveValue('0');
  await expect
    .element(name)
    .toHaveAccessibleDescription('Suggested from the column headers. Sample: Ada Lovelace, Lin.');
  const email = screen.getByRole('combobox', { name: /^Email/u });
  await expect.element(email).toHaveValue('1');
  await expect
    .element(email)
    .toHaveAccessibleDescription(expect.stringContaining('Where we write to them.'));
  await expect.element(screen.getByRole('combobox', { name: 'Plan' })).toHaveValue('2');
  await expect.element(screen.getByRole('status')).toHaveTextContent('Not imported: Notes.');
});

test('a chosen column is confirmed, and one column can feed two fields', async () => {
  const screen = await render(ImportFieldMap, {
    props: {
      target: contactTarget,
      table,
      read: { headerRow: 0, skipRows: 0 },
    },
  });

  const plan = screen.getByRole('combobox', { name: 'Plan' });
  await plan.selectOptions('Name');
  await expect.element(plan).toHaveValue('0');
  await expect
    .element(plan)
    .toHaveAccessibleDescription(
      'Sample: Ada Lovelace, Lin. Not every row fits: Expected "free" | "pro"',
    );
  await expect.element(screen.getByRole('status')).toHaveTextContent('Not imported: Plan, Notes.');
});

test('without a header row, the columns are numbered and nothing is suggested', async () => {
  const screen = await render(ImportFieldMap, {
    props: {
      target: contactTarget,
      table,
      read: { skipRows: 0 },
    },
  });

  const name = screen.getByRole('combobox', { name: /^Full name/u });
  await expect.element(name).toHaveValue('');
  await expect
    .element(screen.getByRole('option', { name: 'Column 1' }).first())
    .toBeInTheDocument();
});

test('a required field with no column shows its error once errors are on', async () => {
  const screen = await render(ImportFieldMap, {
    props: {
      target: contactTarget,
      table: regionOf('Who,Plan\nAda,pro\n'),
      read: { headerRow: 0, skipRows: 0 },
      showErrors: true,
    },
  });

  const email = screen.getByRole('combobox', { name: /^Email/u });
  await expect.element(email).toHaveAttribute('aria-invalid', 'true');
  await expect
    .element(email)
    .toHaveAccessibleDescription(
      expect.stringContaining('Choose a column for this required field.'),
    );
  await expect
    .element(screen.getByRole('combobox', { name: 'Plan' }))
    .not.toHaveAttribute('aria-invalid');
});

/** Opens a field's column options, once its suggestion is in. */
const optionsOf = async (screen: Awaited<ReturnType<typeof renderPeople>>, field: string) => {
  await screen.getByText(`Options for ${field}`).click();
  return screen.getByRole('combobox', { name: 'Use' });
};

const picker = (screen: Awaited<ReturnType<typeof renderPeople>>, field: string) =>
  screen.getByRole('combobox', { name: new RegExp(`^${field}`, 'u') });

const renderPeople = (props: Partial<ComponentProps<typeof ImportFieldMap>> = {}) =>
  render(ImportFieldMap, {
    props: {
      target: personTarget,
      table: peopleRegion,
      read: { headerRow: 0, skipRows: 0 },
      ...props,
    },
  });

test('a constant takes its value from the field’s own literals', async () => {
  const screen = await renderPeople();
  await picker(screen, 'Level').selectOptions('The same value on every row');
  const settings = screen.getByRole('group', { name: 'How Level is filled' });
  await settings.getByRole('combobox', { name: 'Value' }).selectOptions('silver');
  await expect.element(picker(screen, 'Level')).toHaveAccessibleDescription('Sample: silver.');
});

test('a template joins the columns it names, and says when it names none', async () => {
  const screen = await renderPeople();
  const name = picker(screen, 'Name');
  await name.selectOptions('Several columns joined');
  const template = screen.getByRole('textbox', { name: 'Columns to join' });
  await template.fill('{last}, {1}');
  await expect.element(name).toHaveAccessibleDescription('Sample: Lovelace, Ada, Wu, Lin.');
  await expect.element(screen.getByRole('status')).not.toHaveTextContent('First');

  await template.fill('{Surname}');
  await expect.element(name).toHaveAttribute('aria-invalid', 'true');
  await expect
    .element(name)
    .toHaveAccessibleDescription(expect.stringContaining('There is no column named “Surname”.'));
});

test('column options say how dates, numbers and booleans are written', async () => {
  const screen = await renderPeople();
  await screen.getByText('Options for Born').click();
  await screen.getByRole('textbox', { name: 'Dates are written as' }).fill('D/M/YYYY');
  await expect
    .element(picker(screen, 'Born'))
    .toHaveAccessibleDescription('Sample: 1815-12-10T00:00:00.000Z, 1990-04-03T00:00:00.000Z.');

  await screen.getByText('Options for Spent').click();
  await screen.getByRole('combobox', { name: 'Numbers are written as' }).selectOptions('1.234,56');
  await expect.element(picker(screen, 'Spent')).toHaveAccessibleDescription('Sample: 1234.5, 99.');

  await screen.getByText('Options for Active').click();
  await screen.getByRole('textbox', { name: 'Text for true' }).fill('yes');
  await screen.getByRole('textbox', { name: 'Text for false' }).fill('no');
  await expect
    .element(picker(screen, 'Active'))
    .toHaveAccessibleDescription('Sample: true, false.');
});

test('a value map starts from the literals that differ only in case', async () => {
  const screen = await renderPeople({ table: regionOf('Level\nGold\nBasic\n') });
  await (await optionsOf(screen, 'Level')).selectOptions('A different value for each value');
  await expect
    .element(screen.getByRole('combobox', { name: '“Gold” becomes' }))
    .toHaveValue('gold');
  await screen.getByRole('combobox', { name: '“Basic” becomes' }).selectOptions('silver');
  await expect
    .element(picker(screen, 'Level'))
    .toHaveAccessibleDescription('Sample: gold, silver.');
});

test('a malformed pattern is an error on the field at once', async () => {
  const screen = await renderPeople();
  const name = picker(screen, 'Name');
  await name.selectOptions('First');
  await (await optionsOf(screen, 'Name')).selectOptions('What a pattern finds');
  const pattern = screen.getByRole('textbox', { name: 'Regular expression' });
  await pattern.fill('(');
  await expect.element(name).toHaveAttribute('aria-invalid', 'true');
  await pattern.fill('^.');
  await expect.element(name).not.toHaveAttribute('aria-invalid');
  await expect.element(name).toHaveAccessibleDescription('Sample: A, L.');
});

test('the app’s own transforms are offered for their fields, one picker for each column', async () => {
  const transforms = makeTransforms({
    initials: {
      args: Schema.Undefined,
      run: async (values) => values.map((value) => String(value).slice(0, 1)).join(''),
    },
  });
  const screen = await renderPeople({
    transforms,
    transformChoices: [
      {
        name: 'initials',
        label: 'Initials',
        columnLabels: ['Given name', 'Family name'],
        fields: ['name'],
      },
    ],
  });
  await expect
    .element(picker(screen, 'Level').getByRole('option', { name: 'Initials' }))
    .not.toBeInTheDocument();
  const name = picker(screen, 'Name');
  await name.selectOptions('Initials');
  await screen.getByRole('combobox', { name: 'Given name' }).selectOptions('First');
  await screen.getByRole('combobox', { name: 'Family name' }).selectOptions('Last');
  await expect.element(name).toHaveAccessibleDescription('Sample: AL, LW.');
});
