import { expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import CodeEditorFixture from './fixtures/CodeEditorFixture.svelte';

const textbox = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByRole('textbox', { name: 'Chart spec' });

test('is a multi-line textbox named by its FormField label, with how to leave it', async () => {
  const screen = await render(CodeEditorFixture);

  await expect.element(textbox(screen)).toHaveAttribute('aria-multiline', 'true');
  await expect
    .element(textbox(screen))
    .toHaveAccessibleDescription(/Press Escape then Tab to leave the editor/);
  await expect.element(screen.getByRole('status')).toHaveTextContent('No problems');
});

test('invalid JSON marks the field invalid and lists the problem by line', async () => {
  const screen = await render(CodeEditorFixture, { value: '{\n  "a": 1\n  "b": 2\n}' });

  await expect.element(textbox(screen)).toHaveAttribute('aria-invalid', 'true');
  await expect.element(screen.getByRole('status')).toHaveTextContent('1 problem');
  const problem = screen.getByRole('button', { name: /\(line 3\)/ });
  await expect.element(problem).toBeInTheDocument();

  await userEvent.click(problem);
  await expect.element(screen.getByTestId('cursor-line')).toHaveTextContent('3');
  await expect.element(textbox(screen)).toHaveFocus();
});

test('fixing the text clears the problem', async () => {
  const screen = await render(CodeEditorFixture, { value: '{' });
  await expect.element(textbox(screen)).toHaveAttribute('aria-invalid', 'true');

  await userEvent.click(textbox(screen));
  await userEvent.keyboard('{Control>}{End}{/Control}}');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('"{}"');
  await expect.element(textbox(screen)).not.toHaveAttribute('aria-invalid');
  await expect.element(screen.getByRole('status')).toHaveTextContent('No problems');
});

test('Tab indents, and Escape then Tab leaves', async () => {
  const screen = await render(CodeEditorFixture, { value: 'x', lint: false });

  await userEvent.click(textbox(screen));
  await userEvent.keyboard('{Control>}{Home}{/Control}{Tab}');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('"··x"');
  await expect.element(textbox(screen)).toHaveFocus();

  await userEvent.keyboard('{Escape}{Tab}');
  await expect.element(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
});

test('without tabIndents, Tab leaves at once', async () => {
  const screen = await render(CodeEditorFixture, { value: 'x', lint: false, tabIndents: false });

  await userEvent.click(textbox(screen));
  await userEvent.keyboard('{Tab}');
  await expect.element(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
  await expect.element(screen.getByTestId('value')).toHaveTextContent('"x"');
  await expect.element(textbox(screen)).not.toHaveAccessibleDescription(/Escape then Tab/);
});

test('readonly blocks edits but keeps the text selectable', async () => {
  const screen = await render(CodeEditorFixture, { value: 'keep', readonly: true, lint: false });

  await expect.element(textbox(screen)).toHaveAttribute('aria-readonly', 'true');
  await userEvent.click(textbox(screen));
  await userEvent.keyboard('{Control>}a{/Control}');
  expect(getSelection()?.toString()).toBe('keep');
  await userEvent.keyboard('gone');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('"keep"');
});

test('the form submits the text under its name', async () => {
  const screen = await render(CodeEditorFixture, { value: '[1, 2]', lint: false });

  await userEvent.click(textbox(screen));
  await userEvent.keyboard('{Control>}{End}{/Control} ');
  const form = screen.getByTestId('form').element();
  if (!(form instanceof HTMLFormElement)) throw new Error('no form');
  await expect.poll(() => new FormData(form).get('spec')).toBe('[1, 2] ');
});
