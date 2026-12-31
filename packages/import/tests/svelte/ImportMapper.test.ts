import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import type { ImportPreset, ImportResult } from '../../src/svelte/index.ts';
import ImportMapper from '../../src/svelte/ImportMapper.svelte';
import { Xlsx } from '@thomasfosterau/effect-document/ooxml';
import * as Option from 'effect/Option';
import {
  cleanCsv,
  contactTarget,
  csvWithIssues,
  documentFormats,
  fileOf,
  formats,
  iworkFormats,
  numbersFile,
  pagesFile,
  personTarget,
  readerFormats,
  semicolonCsv,
  titledCsv,
  wordFile,
  workbookFile,
} from './fixtures.ts';

// `render` instantiates a generic component at its constraint, so the
// suite's callbacks take any record; the type-level link from the target to
// `records` is pinned by svelte-check over the stories instead.
type Submit = (result: ImportResult<unknown>, signal: AbortSignal) => Promise<void>;

/** The text of the step marked `aria-current="step"`. */
const currentStep = (): string | undefined =>
  document.querySelector('[aria-label="Import progress"] [aria-current="step"]')?.textContent ??
  undefined;

test('a clean CSV goes from file to records', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats, onSubmit },
  });

  await expect.poll(currentStep).toContain('Choose a file');
  const next = screen.getByRole('button', { name: 'Continue' });
  await expect.element(next).toBeDisabled();

  await screen.getByLabelText(/^File to import/u).upload(cleanCsv());
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  await next.click();

  const read = screen.getByRole('heading', { name: 'Check the table' });
  await expect.element(read).toHaveFocus();
  await expect.poll(currentStep).toContain('Check the table');
  await expect
    .element(screen.getByRole('checkbox', { name: 'The first row is the header' }))
    .toBeChecked();
  await expect.element(screen.getByRole('status')).toHaveTextContent('2 rows to import.');
  await next.click();

  const heading = screen.getByRole('heading', { name: 'Match the columns' });
  await expect.element(heading).toHaveFocus();
  await expect.poll(currentStep).toContain('Match the columns');
  await expect.element(screen.getByRole('region', { name: 'Match the columns' })).toBeVisible();
  await next.click();

  await expect.element(screen.getByRole('heading', { name: 'Import' })).toHaveFocus();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    { name: 'Ada Lovelace', email: 'ada@example.com', tier: 'pro' },
    { name: 'Lin', email: 'lin@example.com', tier: 'free' },
  ]);
  expect(result?.spec.fields).toEqual({
    name: { kind: 'column', column: { header: 'Name', index: 0 }, parse: { trimWhitespace: true } },
    email: {
      kind: 'column',
      column: { header: 'E-mail', index: 1 },
      parse: { trimWhitespace: true },
    },
    tier: { kind: 'column', column: { header: 'Plan', index: 2 }, parse: { trimWhitespace: true } },
  });
  expect(result?.spec.fingerprint).toEqual({
    format: 'csv',
    headers: ['name', 'e-mail', 'plan', 'notes'],
  });
});

test('an unmapped required field blocks going on and takes focus', async () => {
  const screen = await render(ImportMapper, {
    props: {
      target: contactTarget,
      formats,
      onSubmit: async () => {},
    },
  });

  await screen
    .getByLabelText(/^File to import/u)
    .upload(fileOf('people.csv', 'Who,Plan\nAda,pro\n'));
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await next.click();
  await next.click();

  const name = screen.getByRole('combobox', { name: /^Full name/u });
  await expect.element(name).toHaveFocus();
  await expect.element(name).toHaveAttribute('aria-invalid', 'true');
  await expect.poll(currentStep).toContain('Match the columns');

  await name.selectOptions('Who');
  await screen.getByRole('combobox', { name: /^Email/u }).selectOptions('Who');
  await next.click();
  await expect.element(screen.getByRole('heading', { name: 'Import' })).toHaveFocus();
});

test('going back keeps the choices', async () => {
  const screen = await render(ImportMapper, {
    props: {
      target: contactTarget,
      formats,
      onSubmit: async () => {},
    },
  });

  await screen.getByLabelText(/^File to import/u).upload(cleanCsv());
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await next.click();
  await screen.getByRole('combobox', { name: 'Plan' }).selectOptions('Notes');
  await next.click();
  await screen.getByRole('button', { name: 'Back' }).click();

  await expect.element(screen.getByRole('heading', { name: 'Match the columns' })).toHaveFocus();
  await expect.element(screen.getByRole('combobox', { name: 'Plan' })).toHaveValue('3');
});

test("rows with issues are left out under 'exclude'", async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: {
      target: contactTarget,
      formats,
      onSubmit,
      invalidRows: 'exclude',
    },
  });

  await screen.getByLabelText(/^File to import/u).upload(csvWithIssues());
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await next.click();
  await next.click();

  await expect.element(screen.getByText('1 row has issues.', { exact: false })).toBeVisible();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();
  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    expect.objectContaining({ name: 'Ada Lovelace' }),
    expect.objectContaining({ name: 'Lin' }),
  ]);
  expect(result?.excluded).toEqual([2]);
});

test('a sheet of a workbook, under a title row the user skips', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats: [...formats, Xlsx.format], onSubmit },
  });

  await screen.getByLabelText(/^File to import/u).upload(
    await workbookFile('contacts.xlsx', {
      Notes: [['Exported from the old system']],
      People: [
        ['Contacts, May', ''],
        ['Name', 'E-mail'],
        ['Ada Lovelace', 'ada@example.com'],
        ['Lin', 'lin@example.com'],
      ],
    }),
  );
  await expect.element(screen.getByText('Detected Excel workbook, 2 tables.')).toBeVisible();
  await screen.getByRole('combobox', { name: 'Table to import' }).selectOptions('People');
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();

  await expect.element(screen.getByRole('heading', { name: 'Check the table' })).toHaveFocus();
  const header = screen.getByRole('checkbox', { name: 'The first row is the header' });
  await expect.element(header).not.toBeChecked();
  await header.click();
  const skip = screen.getByRole('spinbutton', { name: /^Rows to skip at the top/u });
  await skip.fill('1');
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('status')).toHaveTextContent('2 rows to import.');
  await next.click();

  await expect.element(screen.getByRole('combobox', { name: /^Full name/u })).toHaveValue('0');
  await expect.element(screen.getByRole('combobox', { name: /^Email/u })).toHaveValue('1');
  await next.click();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    { name: 'Ada Lovelace', email: 'ada@example.com' },
    { name: 'Lin', email: 'lin@example.com' },
  ]);
  expect(result?.spec.source).toEqual({
    format: 'xlsx',
    readerOptions: {},
    table: [1],
    headerRow: 0,
    skipRows: 1,
  });
});

test('a table of a Word document, told apart by its first cells', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats: documentFormats, onSubmit },
  });
  const file = await wordFile('minutes.docx', [
    [
      ['Action', 'Owner'],
      ['Book the hall', 'Lin'],
    ],
    [
      ['Name', 'E-mail'],
      ['Ada Lovelace', 'ada@example.com'],
    ],
  ]);
  await screen.getByLabelText(/^File to import/u).upload(file);
  await expect.element(screen.getByText('Detected Word document, 2 tables.')).toBeVisible();
  await screen
    .getByRole('combobox', { name: 'Table to import' })
    .selectOptions('Table 2: Name, E-mail');

  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await expect
    .element(screen.getByRole('checkbox', { name: 'The first row is the header' }))
    .toBeChecked();
  await next.click();
  await next.click();
  await screen.getByRole('button', { name: 'Import 1 record' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([{ name: 'Ada Lovelace', email: 'ada@example.com' }]);
});

test('a table of a Pages document, with the header its author declared', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats: iworkFormats, onSubmit },
  });
  await screen.getByLabelText(/^File to import/u).upload(pagesFile());
  await expect.element(screen.getByText('Detected Pages document, 2 tables.')).toBeVisible();
  await screen
    .getByRole('combobox', { name: 'Table to import' })
    .selectOptions('Table 2: Name, E-mail');

  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await expect
    .element(screen.getByRole('checkbox', { name: 'The first row is the header' }))
    .toBeChecked();
  await next.click();
  await next.click();
  await screen.getByRole('button', { name: 'Import 1 record' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([{ name: 'Ada Lovelace', email: 'ada@example.com' }]);
});

test('a Numbers sheet, its typed cells kept', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: personTarget, formats: iworkFormats, onSubmit },
  });
  await screen.getByLabelText(/^File to import/u).upload(numbersFile());
  await expect.element(screen.getByText('Detected Numbers spreadsheet, 1 table.')).toBeVisible();

  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await next.click();
  await next.click();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    {
      name: 'Ada Lovelace',
      born: new Date('1815-12-10T00:00:00.000Z'),
      spent: 1234.5,
      level: 'gold',
      active: true,
    },
    {
      name: 'Lin Wu',
      born: new Date('1990-04-03T00:00:00.000Z'),
      spent: 99,
      level: 'silver',
      active: false,
    },
  ]);
});

test('a semicolon CSV, split by choosing the separator', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats: readerFormats, onSubmit },
  });

  await screen.getByLabelText(/^File to import/u).upload(fileOf('contacts.csv', semicolonCsv));
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();

  await expect.element(screen.getByRole('heading', { name: 'Check the table' })).toHaveFocus();
  await screen.getByRole('combobox', { name: 'Separator' }).selectOptions('Semicolon');
  await expect.element(screen.getByRole('cell', { name: 'ada@example.com' })).toBeVisible();
  await next.click();

  await expect.element(screen.getByRole('heading', { name: 'Match the columns' })).toHaveFocus();
  await expect.element(screen.getByRole('combobox', { name: /^Full name/u })).toHaveValue('0');
  await expect.element(screen.getByRole('combobox', { name: /^Email/u })).toHaveValue('1');
  await next.click();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    { name: 'Ada Lovelace', email: 'ada@example.com', tier: 'pro' },
    { name: 'Lin', email: 'lin@example.com', tier: 'free' },
  ]);
  expect(result?.spec.source).toEqual({
    format: 'csv',
    encoding: 'UTF-8',
    readerOptions: {
      allowVariableColumns: Option.some(true),
      inferTypes: Option.some(true),
      dialect: Option.some({ separator: ';', linebreak: '\n', wrapper: '"', doubleWrapper: '""' }),
    },
    table: [0],
    headerRow: 0,
    skipRows: 0,
  });
});

test('a title line narrower than the table, read with ragged rows and skipped', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats: readerFormats, onSubmit },
  });

  await screen.getByLabelText(/^File to import/u).upload(fileOf('contacts.csv', titledCsv));
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();

  await expect
    .element(screen.getByRole('checkbox', { name: 'Rows may have different numbers of fields' }))
    .toBeChecked();
  const skip = screen.getByRole('spinbutton', { name: /^Rows to skip at the top/u });
  await skip.fill('1');
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('status')).toHaveTextContent('2 rows to import.');
  await next.click();
  await next.click();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    { name: 'Ada Lovelace', email: 'ada@example.com', tier: 'pro' },
    { name: 'Lin', email: 'lin@example.com', tier: 'free' },
  ]);
  expect(result?.spec.source.skipRows).toBe(1);
  expect(result?.spec.source.readerOptions).toEqual({
    allowVariableColumns: Option.some(true),
    inferTypes: Option.some(true),
  });
});

test('a format without a reader factory reads as before, with no reader options', async () => {
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats, onSubmit: async () => {} },
  });

  await screen.getByLabelText(/^File to import/u).upload(cleanCsv());
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  await screen.getByRole('button', { name: 'Continue' }).click();

  await expect.element(screen.getByRole('heading', { name: 'Check the table' })).toHaveFocus();
  await expect.element(screen.getByRole('combobox', { name: 'Separator' })).not.toBeInTheDocument();
});

test('a file in another text encoding is decoded as the one it looks like', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats: readerFormats, onSubmit },
  });

  // "René" in Windows-1252: its é is the one byte 0xE9, not valid UTF-8.
  const bytes = new Uint8Array([
    ...new TextEncoder().encode('Name,E-mail\nRen'),
    0xe9,
    ...new TextEncoder().encode(',rene@example.com\n'),
  ]);
  await screen
    .getByLabelText(/^File to import/u)
    .upload(new File([bytes], 'contacts.csv', { type: 'text/csv' }));
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await expect.element(screen.getByRole('cell', { name: 'René' })).toBeVisible();
  await next.click();
  await next.click();
  await screen.getByRole('button', { name: 'Import 1 record' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([{ name: 'René', email: 'rene@example.com' }]);
  expect(result?.spec.source.encoding).toBe('windows-1252');
});

test('a transform chosen in the map is applied to every row and kept in the spec', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats, onSubmit },
  });
  await screen
    .getByLabelText(/^File to import/u)
    .upload(fileOf('people.csv', 'First,Last,Email\nAda,Lovelace,ada@example.com\n'));
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await next.click();

  const name = screen.getByRole('combobox', { name: /^Full name/u });
  await name.selectOptions('Several columns joined');
  await next.click();
  await expect.element(name).toHaveFocus();
  await expect
    .element(name)
    .toHaveAccessibleDescription(expect.stringContaining('Fill in the settings for this field.'));

  await screen.getByRole('textbox', { name: 'Columns to join' }).fill('{First} {Last}');
  await next.click();
  await screen.getByRole('button', { name: 'Import 1 record' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([{ name: 'Ada Lovelace', email: 'ada@example.com' }]);
  expect(result?.spec.fields['name']).toEqual({
    kind: 'template',
    template: '{0} {1}',
    columns: [
      { header: 'First', index: 0 },
      { header: 'Last', index: 1 },
    ],
  });
});

test('a field’s issues lead back to its mapping, and fixes survive the trip', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats, onSubmit },
  });
  await screen.getByLabelText(/^File to import/u).upload(csvWithIssues());
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await next.click();
  await next.click();

  await screen.getByRole('button', { name: /^Row 3, E-mail/u }).click();
  await userEvent.keyboard('{Enter}');
  await screen.getByRole('textbox', { name: 'E-mail' }).fill('nia at example.com');
  await userEvent.keyboard('{Enter}');
  await screen.getByRole('button', { name: 'Email: 1 row' }).click();
  await expect.element(screen.getByRole('combobox', { name: /^Email/u })).toHaveFocus();

  await next.click();
  await expect
    .element(screen.getByRole('gridcell', { name: /nia at example.com/u }).first())
    .toBeVisible();
});

/** A mapping saved from a semicolon CSV with a title line, whose name comes from two columns. */
const exportPreset: ImportPreset = {
  name: 'Monthly export',
  spec: {
    version: 1,
    source: {
      format: 'csv',
      encoding: 'UTF-8',
      readerOptions: {
        allowVariableColumns: Option.some(true),
        inferTypes: Option.some(true),
        dialect: Option.some({
          separator: ';',
          linebreak: '\n',
          wrapper: '"',
          doubleWrapper: '""',
        }),
      },
      table: [0],
      headerRow: 0,
      skipRows: 1,
    },
    fields: {
      name: {
        kind: 'template',
        template: '{0} {1}',
        columns: [
          { header: 'First', index: 0 },
          { header: 'Last', index: 1 },
        ],
      },
      email: { kind: 'column', column: { header: 'Contact', index: 2 } },
      tier: { kind: 'skip' },
    },
    fingerprint: { format: 'csv', headers: ['first', 'last', 'contact'] },
  },
};

test('a saved mapping made for the same columns is used, however the file is read', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportMapper, {
    props: {
      target: contactTarget,
      formats: readerFormats,
      onSubmit,
      presets: [
        {
          name: 'Something else',
          spec: { ...exportPreset.spec, fingerprint: { format: 'csv', headers: ['sku'] } },
        },
        exportPreset,
      ],
    },
  });
  await screen
    .getByLabelText(/^File to import/u)
    .upload(fileOf('june.csv', 'June\nContact;Last;First\nada@example.com;Lovelace;Ada\n'));
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();

  const picker = screen.getByRole('combobox', { name: 'Saved mapping' });
  await expect.element(picker).toHaveDisplayValue('Monthly export');
  await expect
    .element(picker)
    .toHaveAccessibleDescription('Chosen because it was made for a file with the same columns.');
  await next.click();
  await next.click();
  await screen.getByRole('button', { name: 'Import 1 record' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([{ name: 'Ada Lovelace', email: 'ada@example.com' }]);
});

test('a saved mapping can be turned down, and stays so after going back', async () => {
  const preset: ImportPreset = {
    name: 'Emails as names',
    spec: {
      ...exportPreset.spec,
      source: { format: 'csv', readerOptions: {}, table: [0], headerRow: 0, skipRows: 0 },
      fields: { name: { kind: 'column', column: { header: 'E-mail', index: 1 } } },
      fingerprint: { format: 'csv', headers: ['name', 'e-mail', 'plan', 'notes'] },
    },
  };
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats, onSubmit: async () => {}, presets: [preset] },
  });
  await screen.getByLabelText(/^File to import/u).upload(cleanCsv());
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  const picker = screen.getByRole('combobox', { name: 'Saved mapping' });
  await expect.element(picker).toHaveDisplayValue('Emails as names');
  await next.click();
  const name = screen.getByRole('combobox', { name: /^Full name/u });
  await expect.element(name).toHaveDisplayValue('E-mail');

  const back = screen.getByRole('button', { name: 'Back' });
  await back.click();
  await picker.selectOptions('None');
  await back.click();
  await next.click();
  await expect.element(picker).toHaveDisplayValue('None');
  await next.click();
  await expect.element(name).toHaveDisplayValue('Name');
});

test('the mapping is saved under the name given, and a failure can be tried again', async () => {
  const onSaveMapping = vi
    .fn<(preset: ImportPreset, signal: AbortSignal) => Promise<void>>()
    .mockRejectedValueOnce(new Error('You are offline.'))
    .mockResolvedValue();
  const screen = await render(ImportMapper, {
    props: { target: contactTarget, formats, onSubmit: async () => {}, onSaveMapping },
  });
  await screen.getByLabelText(/^File to import/u).upload(cleanCsv());
  await expect.element(screen.getByText('Detected CSV, 1 table.')).toBeVisible();
  const next = screen.getByRole('button', { name: 'Continue' });
  await next.click();
  await next.click();
  await next.click();

  const save = screen.getByRole('button', { name: 'Save mapping' });
  const name = screen.getByRole('textbox', { name: 'Mapping name' });
  await save.click();
  await expect.element(name).toHaveFocus();
  await expect.element(name).toHaveAccessibleDescription('Give the mapping a name.');
  expect(onSaveMapping).not.toHaveBeenCalled();

  await name.fill('Contacts');
  await save.click();
  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('The mapping could not be saved. You are offline.');
  await save.click();
  await expect.element(screen.getByText('Mapping saved.')).toBeVisible();
  const [preset] = onSaveMapping.mock.calls[1] ?? [];
  expect(preset?.name).toBe('Contacts');
  expect(preset?.spec.fields['name']).toMatchObject({ kind: 'column', column: { header: 'Name' } });
});
