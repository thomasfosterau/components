import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import EditableFixture from './fixtures/EditableFixture.svelte';
import { instanceOf } from '../dom.ts';

type Submit = (next: string, signal: AbortSignal) => Promise<string>;

test('the edit button opens the input, focused with its text selected', async () => {
  const screen = await render(EditableFixture, { onSubmit: vi.fn<Submit>() });

  await userEvent.click(screen.getByRole('button', { name: 'Edit garden name' }));

  const input = screen.getByRole('textbox', { name: 'Garden name' });
  await expect.element(input).toHaveFocus();
  const element = instanceOf(input.element(), HTMLInputElement);
  expect([element.selectionStart, element.selectionEnd]).toEqual([0, 'Back garden'.length]);
});

test('Enter saves, shows the resolved value and returns focus to the edit button', async () => {
  const onSubmit = vi.fn<Submit>(async (next) => next.trim());
  const screen = await render(EditableFixture, { onSubmit });

  await userEvent.click(screen.getByRole('button', { name: 'Edit garden name' }));
  await userEvent.keyboard('  Kitchen garden  {Enter}');

  expect(onSubmit).toHaveBeenCalledWith('  Kitchen garden  ', expect.any(AbortSignal));
  await expect.element(screen.getByTestId('bound')).toHaveTextContent(/^Kitchen garden$/);
  await expect.element(screen.getByRole('button', { name: 'Edit garden name' })).toHaveFocus();
  await expect.poll(() => screen.getByRole('textbox').elements()).toHaveLength(0);
});

test('a refused save keeps the editor open, the old value, and says why', async () => {
  const onSubmit = vi.fn<Submit>(async () => {
    throw new Error('That name is taken.');
  });
  const screen = await render(EditableFixture, { onSubmit });

  await userEvent.click(screen.getByRole('button', { name: 'Edit garden name' }));
  await userEvent.keyboard('Front{Enter}');

  await expect.element(screen.getByRole('alert')).toHaveTextContent('That name is taken.');
  await expect
    .element(screen.getByRole('textbox', { name: 'Garden name' }))
    .toHaveAttribute('aria-invalid', 'true');
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Back garden');
});

test('Escape cancels without saving; blur does nothing', async () => {
  const onSubmit = vi.fn<Submit>();
  const screen = await render(EditableFixture, { onSubmit });

  await userEvent.click(screen.getByRole('button', { name: 'Edit garden name' }));
  await userEvent.keyboard('Front');
  await userEvent.click(document.body);
  await expect.element(screen.getByRole('textbox', { name: 'Garden name' })).toBeInTheDocument();

  await userEvent.click(screen.getByRole('textbox', { name: 'Garden name' }));
  await userEvent.keyboard('{Escape}');
  expect(onSubmit).not.toHaveBeenCalled();
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Back garden');
  await expect.element(screen.getByRole('button', { name: 'Edit garden name' })).toHaveFocus();
});

test('multiline: Enter is a newline and Ctrl+Enter saves', async () => {
  const onSubmit = vi.fn<Submit>(async (next) => next);
  const screen = await render(EditableFixture, { onSubmit, multiline: true, initial: '' });

  await userEvent.click(screen.getByRole('button', { name: 'Edit garden name' }));
  await userEvent.keyboard('One{Enter}Two');
  expect(onSubmit).not.toHaveBeenCalled();
  await userEvent.keyboard('{Control>}{Enter}{/Control}');

  expect(onSubmit).toHaveBeenCalledWith('One\nTwo', expect.any(AbortSignal));
});

test('unmounting mid-save aborts the signal', async () => {
  let seen: AbortSignal | undefined;
  const onSubmit = vi.fn<Submit>(
    (_next, signal) =>
      new Promise((_resolve, reject) => {
        seen = signal;
        signal.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
  const screen = await render(EditableFixture, { onSubmit });

  await userEvent.click(screen.getByRole('button', { name: 'Edit garden name' }));
  await userEvent.keyboard('{Enter}');
  await expect
    .element(screen.getByRole('button', { name: 'Save' }))
    .toHaveAttribute('aria-busy', 'true');
  await screen.unmount();

  expect(seen?.aborted).toBe(true);
});
