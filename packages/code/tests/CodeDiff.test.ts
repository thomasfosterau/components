import { expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import CodeDiff from '../src/lib/CodeDiff.svelte';

test('names both sides, counts the changes, and keeps the original read-only', async () => {
  const screen = await render(CodeDiff, { original: 'a\nb\nc', modified: 'a\nB\nc' });

  const original = screen.getByRole('textbox', { name: 'Original' });
  await expect.element(original).toHaveAttribute('aria-readonly', 'true');
  await expect.element(screen.getByRole('textbox', { name: 'Changed' })).toBeInTheDocument();
  await expect.element(screen.getByRole('status')).toHaveTextContent('1 change');

  await userEvent.click(original);
  await userEvent.keyboard('x');
  await expect.element(original).toHaveTextContent('abc');
});

test('editing the changed side back to the original clears the count', async () => {
  const screen = await render(CodeDiff, { original: 'a', modified: 'ab' });
  await expect.element(screen.getByRole('status')).toHaveTextContent('1 change');

  await userEvent.click(screen.getByRole('textbox', { name: 'Changed' }));
  await userEvent.keyboard('{Control>}{End}{/Control}{Backspace}');
  await expect.element(screen.getByRole('status')).toHaveTextContent('No changes');
});
