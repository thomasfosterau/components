import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import AutocompleteFixture from './fixtures/AutocompleteFixture.svelte';
import { instanceOf } from '../dom.ts';

const field = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByRole('combobox', { name: 'Plant' });

test('mode="list": the text filters the suggestions, and is the value as typed', async () => {
  const screen = await render(AutocompleteFixture, {});

  await expect.element(field(screen)).toHaveAttribute('aria-autocomplete', 'list');
  await userEvent.fill(field(screen), 'rosa');

  await expect.element(screen.getByRole('option', { name: 'Rosa canina' })).toBeVisible();
  expect(screen.getByRole('option').elements()).toHaveLength(2);
  await expect.element(screen.getByTestId('value')).toHaveTextContent('rosa');
});

test('picking a suggestion writes it into the input, and the form posts the text', async () => {
  const onPick = vi.fn<(suggestion: string) => void>();
  const onSubmitted = vi.fn<(data: FormData) => void>();
  const screen = await render(AutocompleteFixture, { onPick, onSubmitted });

  await userEvent.fill(field(screen), 'rug');
  await userEvent.click(screen.getByRole('option', { name: 'Rosa rugosa' }));

  await expect.element(field(screen)).toHaveValue('Rosa rugosa');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('Rosa rugosa');
  expect(onPick).toHaveBeenCalledWith('Rosa rugosa');

  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSubmitted.mock.calls[0]?.[0]?.get('plant')).toBe('Rosa rugosa');
});

test('free text that matches nothing is kept, and Enter submits it', async () => {
  const onSubmitted = vi.fn<(data: FormData) => void>();
  const screen = await render(AutocompleteFixture, { onSubmitted });

  await userEvent.fill(field(screen), 'Lavandula');
  await expect.element(screen.getByText('No suggestions')).toBeVisible();
  await userEvent.keyboard('{Enter}');

  expect(onSubmitted.mock.calls[0]?.[0]?.get('plant')).toBe('Lavandula');
});

test('mode="none": the suggestions are shown unfiltered', async () => {
  const screen = await render(AutocompleteFixture, { mode: 'none' });

  await userEvent.fill(field(screen), 'zz');
  expect(screen.getByRole('option').elements()).toHaveLength(4);
});

test('mode="both": the highlighted suggestion is previewed, its rest selected', async () => {
  const screen = await render(AutocompleteFixture, { mode: 'both' });

  await userEvent.click(field(screen));
  await userEvent.keyboard('Rosa r');
  const input = instanceOf(field(screen).element(), HTMLInputElement);
  await expect.element(field(screen)).toHaveValue('Rosa rugosa');
  expect([input.selectionStart, input.selectionEnd]).toEqual([6, 11]);
  expect(screen.getByRole('option').elements()).toHaveLength(1);

  // Backspace removes the completion rather than bringing it back.
  await userEvent.keyboard('{Backspace}');
  await expect.element(field(screen)).toHaveValue('Rosa r');
});

test('mode="inline": previews without filtering', async () => {
  const screen = await render(AutocompleteFixture, { mode: 'inline' });

  await userEvent.click(field(screen));
  await userEvent.keyboard('Ros');
  await expect.element(field(screen)).toHaveValue('Rosa canina');
  expect(screen.getByRole('option').elements()).toHaveLength(4);
});

test('inline: the list is in the page from the start, with no popup', async () => {
  const screen = await render(AutocompleteFixture, { inline: true, limit: 2 });

  await expect.element(screen.getByRole('listbox')).toBeVisible();
  expect(screen.getByRole('option').elements()).toHaveLength(2);
  await userEvent.fill(field(screen), 'rubus');
  await expect.element(screen.getByRole('option', { name: 'Rubus fruticosus' })).toBeVisible();
});

test('Escape closes the list, then a second Escape clears the text', async () => {
  const screen = await render(AutocompleteFixture, {});

  await userEvent.fill(field(screen), 'rosa');
  await userEvent.keyboard('{Escape}');
  await expect.element(field(screen)).toHaveAttribute('aria-expanded', 'false');
  await expect.element(field(screen)).toHaveValue('rosa');

  await userEvent.keyboard('{Escape}');
  await expect.element(field(screen)).toHaveValue('');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('');
});
