import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { createRawSnippet } from 'svelte';
import { render } from 'vitest-browser-svelte';
import type { FieldOption } from '../../src/lib/fields/field-types.ts';
import Select from '../../src/lib/fields/Select.svelte';

const RANKS = [
  { value: 'family', label: 'Family' },
  { value: 'genus', label: 'Genus' },
  { value: 'cultivar', label: 'Cultivar', disabled: true },
];

test('is a native combobox listing its options', async () => {
  const screen = await render(Select, { 'aria-label': 'Rank', options: RANKS, value: 'genus' });

  const select = screen.getByRole('combobox', { name: 'Rank' });
  await expect.element(select).toHaveValue('genus');
  expect(screen.getByRole('option').elements()).toHaveLength(3);
});

test('selecting an option updates the value', async () => {
  const screen = await render(Select, { 'aria-label': 'Rank', options: RANKS, value: 'genus' });

  const select = screen.getByRole('combobox', { name: 'Rank' });
  await userEvent.selectOptions(select, 'family');
  await expect.element(select).toHaveValue('family');
});

test('a disabled option is disabled', async () => {
  const screen = await render(Select, { 'aria-label': 'Rank', options: RANKS });

  await expect.element(screen.getByRole('option', { name: 'Cultivar' })).toBeDisabled();
});

test('the placeholder is a disabled first option, selected while the value is empty', async () => {
  const screen = await render(Select, {
    'aria-label': 'Rank',
    options: RANKS,
    placeholder: 'Choose a rank',
    value: '',
  });

  const placeholder = screen.getByRole('option', { name: 'Choose a rank' });
  await expect.element(placeholder).toBeDisabled();
  await expect.element(screen.getByRole('combobox', { name: 'Rank' })).toHaveValue('');
});

test('clearable keeps the placeholder selectable, so a chosen value can be cleared', async () => {
  const screen = await render(Select, {
    'aria-label': 'Licence',
    options: RANKS,
    placeholder: 'No licence',
    clearable: true,
    value: 'genus',
  });

  const select = screen.getByRole('combobox', { name: 'Licence' });
  await expect.element(screen.getByRole('option', { name: 'No licence' })).not.toBeDisabled();
  await userEvent.selectOptions(select, '');
  await expect.element(select).toHaveValue('');
});

test('bare strings become options whose value is their label', async () => {
  const screen = await render(Select, {
    'aria-label': 'Bed',
    options: ['North', 'South'],
    value: 'South',
  });

  await expect.element(screen.getByRole('combobox', { name: 'Bed' })).toHaveValue('South');
  await expect.element(screen.getByRole('option', { name: 'North' })).toHaveValue('North');
});

test('invalid marks the control and carries the description', async () => {
  const screen = await render(Select, {
    'aria-label': 'Rank',
    options: RANKS,
    invalid: true,
    describedBy: 'rank-error',
  });

  const select = screen.getByRole('combobox', { name: 'Rank' });
  await expect.element(select).toHaveAttribute('aria-invalid', 'true');
  await expect.element(select).toHaveAttribute('aria-describedby', 'rank-error');
  await expect.element(select).toHaveClass('select-error');
});

test('option content renders inside each option, which keeps its label as its name and its value', async () => {
  const option = createRawSnippet((entry: () => FieldOption) => ({
    render: () => `<span class="rank"><span class="swatch"></span>${entry().label}</span>`,
  }));
  const screen = await render(Select, {
    'aria-label': 'Rank',
    options: RANKS,
    value: 'genus',
    option,
  });

  // The content of a closed select has no box, so the option is found with hidden content included.
  const genus = screen.getByRole('option', { name: 'Genus', exact: true, includeHidden: true });
  await expect.element(genus).toBeInTheDocument();
  expect(genus.element().querySelector('.rank')).not.toBeNull();
  const select = screen.getByRole('combobox', { name: 'Rank' });
  await userEvent.selectOptions(select, 'family');
  await expect.element(select).toHaveValue('family');
});

test('grouped options are listed under an optgroup of that label', async () => {
  const screen = await render(Select, {
    'aria-label': 'Rank',
    options: [
      { value: 'family', label: 'Family', group: 'Major' },
      { value: 'genus', label: 'Genus', group: 'Major' },
      { value: 'cultivar', label: 'Cultivar' },
    ],
  });

  const groups = [
    ...screen.getByRole('combobox', { name: 'Rank' }).element().querySelectorAll('optgroup'),
  ];
  expect(groups.map((group) => group.label)).toEqual(['Major']);
  expect(groups[0]?.querySelectorAll('option')).toHaveLength(2);
});
