import { sourceTableFromGrid, type ImportSpec } from '@thomasfosterau/components-import';
import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import type { ImportResult } from '../../src/svelte/index.ts';
import ImportSubmit from '../../src/svelte/ImportSubmit.svelte';
import { contactTarget } from './fixtures.ts';

const spec: ImportSpec = {
  version: 1,
  source: { format: 'csv', readerOptions: {}, table: [0], headerRow: 0, skipRows: 0 },
  fields: {
    name: { kind: 'column', column: { header: 'Name', index: 0 } },
    email: { kind: 'column', column: { header: 'Email', index: 1 } },
    tier: { kind: 'skip' },
  },
  fingerprint: { format: 'csv', headers: ['name', 'email'] },
};

const table = sourceTableFromGrid(
  [
    ['Name', 'Email'],
    ['Ada', 'ada@example.com'],
    ['Nia', 'not-an-email'],
    ['Lin', 'lin@example.com'],
  ],
  { headerRow: 0, skipRows: 0 },
);

// `render` instantiates a generic component at its constraint, so the
// suite's callbacks take any record; the type-level link from the target to
// `records` is pinned by svelte-check over the stories instead.
type Submit = (result: ImportResult<unknown>, signal: AbortSignal) => Promise<void>;

test('lists each row with issues and blocks the import by default', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportSubmit, {
    props: { target: contactTarget, spec, table, onSubmit },
  });

  await expect.element(screen.getByText('2 records are ready to import.')).toBeVisible();
  await expect.element(screen.getByText('1 row has issues.', { exact: false })).toBeVisible();
  await expect
    .element(screen.getByRole('list', { name: 'Fields with issues' }))
    .toHaveTextContent('Email: 1 row');
  const cell = screen.getByRole('gridcell', { name: /not-an-email/u }).first();
  await expect.element(cell).toHaveAttribute('aria-invalid', 'true');
  await expect
    .element(screen.getByRole('button', { name: /^Row 3, Email: Expected a string/u }))
    .toBeVisible();
  await expect.element(screen.getByRole('gridcell', { name: 'Ada' })).not.toBeInTheDocument();
  await expect.element(screen.getByRole('button', { name: 'Import 2 records' })).toBeDisabled();
});

test('a fixed cell is mapped again, and the fix is handed over', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportSubmit, {
    props: { target: contactTarget, spec, table, onSubmit },
  });

  await screen.getByRole('button', { name: /^Row 3, Email/u }).click();
  await userEvent.keyboard('{Enter}');
  const editor = screen.getByRole('textbox', { name: 'Email' });
  await editor.fill('still wrong');
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('button', { name: /^Row 3, Email/u })).toBeVisible();
  await expect.element(screen.getByRole('button', { name: 'Import 2 records' })).toBeDisabled();

  await screen.getByRole('button', { name: /^Row 3, Email/u }).click();
  await userEvent.keyboard('{Enter}');
  await editor.fill('nia@example.com');
  await userEvent.keyboard('{Enter}');
  // The row stays in the grid, fixed.
  await expect.element(screen.getByRole('gridcell', { name: 'nia@example.com' })).toBeVisible();
  await screen.getByRole('button', { name: 'Import 3 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    { name: 'Ada', email: 'ada@example.com' },
    { name: 'Nia', email: 'nia@example.com' },
    { name: 'Lin', email: 'lin@example.com' },
  ]);
  expect(result?.edits).toEqual([{ row: 2, column: 1, value: 'nia@example.com' }]);
});

test('a row left out no longer blocks the import, and any row can be', async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportSubmit, {
    props: { target: contactTarget, spec, table, onSubmit },
  });

  await screen.getByRole('checkbox', { name: 'Show every row' }).click();
  await expect.element(screen.getByRole('gridcell', { name: 'Ada', exact: true })).toBeVisible();
  const boxes = screen.getByRole('checkbox', { name: 'Import' });
  await boxes.nth(1).click();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();
  await expect.element(screen.getByText('Imported.')).toBeVisible();

  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toHaveLength(2);
  expect(result?.excluded).toEqual([2]);
  expect(result?.invalid).toEqual([]);
});

test("under 'exclude', imports the rest and names the rows left out", async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportSubmit, {
    props: {
      target: contactTarget,
      spec,
      table,
      onSubmit,
      invalidRows: 'exclude',
    },
  });

  await expect.element(screen.getByText('They will be left out.', { exact: false })).toBeVisible();
  await screen.getByRole('button', { name: 'Import 2 records' }).click();

  await expect.element(screen.getByText('Imported.')).toBeVisible();
  const [result, signal] = onSubmit.mock.calls[0] ?? [];
  expect(result?.records).toEqual([
    { name: 'Ada', email: 'ada@example.com' },
    { name: 'Lin', email: 'lin@example.com' },
  ]);
  expect(result?.excluded).toEqual([2]);
  expect(result?.invalid).toEqual([]);
  expect(result?.spec).toBe(spec);
  expect(signal).toBeInstanceOf(AbortSignal);
});

test("under 'allow', passes the rows with issues on", async () => {
  const onSubmit = vi.fn<Submit>(async () => {});
  const screen = await render(ImportSubmit, {
    props: {
      target: contactTarget,
      spec,
      table,
      onSubmit,
      invalidRows: 'allow',
    },
  });

  await screen.getByRole('button', { name: 'Import 2 records' }).click();

  await expect.element(screen.getByText('Imported.')).toBeVisible();
  const [result] = onSubmit.mock.calls[0] ?? [];
  expect(result?.excluded).toEqual([]);
  expect(result?.invalid.map((row) => row.row)).toEqual([2]);
});

test('a failed submit is an alert, and the import can be tried again', async () => {
  const onSubmit = vi.fn<Submit>(async () => {
    throw new Error('The server is down.');
  });
  const screen = await render(ImportSubmit, {
    props: {
      target: contactTarget,
      spec,
      table,
      onSubmit,
      invalidRows: 'exclude',
    },
  });

  const button = screen.getByRole('button', { name: 'Import 2 records' });
  await button.click();

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('The import failed. The server is down.');
  await expect.element(button).toBeEnabled();
});

test('a table larger than maxRows is refused', async () => {
  const screen = await render(ImportSubmit, {
    props: {
      target: contactTarget,
      spec,
      table,
      onSubmit: async () => {},
      maxRows: 2,
    },
  });

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('This table has 3 rows; an import takes at most 2.');
  await expect.element(screen.getByRole('button')).not.toBeInTheDocument();
});
