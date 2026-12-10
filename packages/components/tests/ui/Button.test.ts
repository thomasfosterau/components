import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import type { MouseEventHandler } from 'svelte/elements';
import Button from '../../src/lib/ui/Button.svelte';
import { textSnippet } from './snippets.ts';

/** Playwright refuses to click an `aria-disabled` element, so these tests click it directly. */
const press = (element: Element): void => {
  if (element instanceof HTMLElement) element.click();
};

test('is a real button with its children as its accessible name', async () => {
  const screen = await render(Button, { children: textSnippet('Save changes') });

  await expect.element(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
});

test('defaults to type="button" so it cannot submit a form by accident', async () => {
  const screen = await render(Button, { children: textSnippet('Save changes') });

  await expect.element(screen.getByRole('button')).toHaveAttribute('type', 'button');
});

test('activates on Enter and on Space from the keyboard', async () => {
  const onclick = vi.fn<MouseEventHandler<HTMLButtonElement>>();
  const screen = await render(Button, { children: textSnippet('Save changes'), onclick });

  await userEvent.tab();
  await expect.element(screen.getByRole('button')).toHaveFocus();

  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard(' ');

  expect(onclick).toHaveBeenCalledTimes(2);
});

test('loading is busy AND disabled, and the name does not change', async () => {
  const screen = await render(Button, { children: textSnippet('Save changes'), loading: true });

  const button = screen.getByRole('button', { name: 'Save changes' });
  await expect.element(button).toHaveAttribute('aria-busy', 'true');
  await expect.element(button).toBeDisabled();
});

test('applies the tone, variant and size classes and merges the caller’s last', async () => {
  const screen = await render(Button, {
    children: textSnippet('Save changes'),
    tone: 'primary',
    variant: 'outline',
    size: 'sm',
    block: true,
    class: 'mt-4',
  });

  const button = screen.getByRole('button');
  await expect.element(button).toHaveClass('btn');
  await expect.element(button).toHaveClass('btn-primary');
  await expect.element(button).toHaveClass('btn-outline');
  await expect.element(button).toHaveClass('btn-sm');
  await expect.element(button).toHaveClass('btn-block');
  await expect.element(button).toHaveClass('mt-4');
});

test('focusableWhenDisabled stays in the tab order and ignores Enter, Space and click', async () => {
  const onclick = vi.fn<MouseEventHandler<HTMLButtonElement>>();
  const screen = await render(Button, {
    children: textSnippet('Publish'),
    disabled: true,
    focusableWhenDisabled: true,
    onclick,
  });

  const button = screen.getByRole('button', { name: 'Publish' });
  await expect.element(button).toHaveAttribute('aria-disabled', 'true');
  await expect.element(button).not.toHaveAttribute('disabled');

  await userEvent.tab();
  await expect.element(button).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard(' ');
  press(button.element());

  expect(onclick).not.toHaveBeenCalled();
});

test('focusableWhenDisabled keeps focus on a button that starts loading', async () => {
  const screen = await render(Button, {
    children: textSnippet('Save'),
    focusableWhenDisabled: true,
  });

  const button = screen.getByRole('button', { name: 'Save' });
  await userEvent.tab();
  await screen.rerender({
    children: textSnippet('Save'),
    focusableWhenDisabled: true,
    loading: true,
  });

  await expect.element(button).toHaveAttribute('aria-busy', 'true');
  await expect.element(button).toHaveAttribute('aria-disabled', 'true');
  await expect.element(button).toHaveFocus();
});

test('a focusable disabled submit button does not submit its form', async () => {
  const form = document.createElement('form');
  const onsubmit = vi.fn<(event: SubmitEvent) => void>((event) => event.preventDefault());
  form.addEventListener('submit', onsubmit);
  document.body.append(form);
  const screen = await render(Button, {
    target: form,
    props: {
      children: textSnippet('Send'),
      type: 'submit',
      disabled: true,
      focusableWhenDisabled: true,
    },
  });

  await expect.element(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  press(screen.getByRole('button', { name: 'Send' }).element());

  expect(onsubmit).not.toHaveBeenCalled();
  form.remove();
});
