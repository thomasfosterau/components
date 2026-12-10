import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import FormFixture from './fixtures/FormFixture.svelte';

const submit = async (invalid: readonly string[], focusInvalid?: boolean) => {
  const screen = await render(FormFixture, { invalid, focusInvalid });
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  return screen;
};

test('the form skips native validation', async () => {
  const screen = await render(FormFixture, { invalid: [] });

  await expect.element(screen.getByRole('form', { name: 'Plan' })).toHaveAttribute('novalidate');
});

test('focuses the first invalid control and selects its text, skipping a disabled one', async () => {
  const screen = await submit(['locked', 'name', 'notes']);

  const name = screen.getByRole('textbox', { name: 'Name' });
  await expect.element(name).toHaveFocus();
  const element = name.element();
  expect(element instanceof HTMLInputElement && element.selectionEnd).toBe('Fern'.length);
});

test('an invalid group that cannot take focus passes it to its checked radio', async () => {
  const screen = await submit(['size', 'name']);

  await expect.element(screen.getByRole('radio', { name: 'Large' })).toHaveFocus();
});

test('an invalid native radio passes focus to its group’s checked radio', async () => {
  const screen = await submit(['tone', 'name']);

  await expect.element(screen.getByRole('radio', { name: 'Cool' })).toHaveFocus();
});

test('a control joined by form= counts, in document order', async () => {
  const screen = await submit(['notes']);

  await expect.element(screen.getByRole('textbox', { name: 'Notes' })).toHaveFocus();
});

test('focusInvalid={false} leaves focus on the submit button', async () => {
  const screen = await submit(['name'], false);

  await expect.element(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
});
