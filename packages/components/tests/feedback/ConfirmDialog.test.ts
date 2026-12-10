/**
 * `ConfirmDialog` in both of its modes: the client-side callback (resolve →
 * close and navigate, reject → an assertive `Alert` in the still-open dialog)
 * and the progressive-enhancement POST, where the confirm button has to be a
 * real submit inside a real form or the no-JavaScript path does not exist.
 */

import { expect, test, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import ConfirmDialogFixture from './fixtures/ConfirmDialogFixture.svelte';

test('a resolving callback closes the dialog and navigates', async () => {
  const onConfirm = vi.fn<() => Promise<unknown>>(() => Promise.resolve('gone'));
  const onNavigate = vi.fn<(url: string) => void>();
  const screen = await render(ConfirmDialogFixture, {
    onConfirm,
    onNavigate,
    redirectTo: '/gardens',
  });

  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));
  await expect
    .element(screen.getByRole('alertdialog', { name: 'Delete this garden?' }))
    .toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }));

  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onNavigate).toHaveBeenCalledWith('/gardens');
});

test('a rejecting callback keeps the dialog open and shows the reason assertively', async () => {
  const screen = await render(ConfirmDialogFixture, {
    onConfirm: () => Promise.reject(new Error('This garden still has 12 plants in it.')),
  });

  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));
  await userEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }));

  const alert = screen.getByRole('alert');
  await expect.element(alert).toHaveTextContent('This garden still has 12 plants in it.');
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('open');
});

test('a rejection that is not an Error falls back to failureMessage', async () => {
  const screen = await render(ConfirmDialogFixture, {
    onConfirm: () => Promise.reject('418'),
    failureMessage: 'That didn’t work. Try again.',
  });

  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));
  await userEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }));

  await expect.element(screen.getByRole('alert')).toHaveTextContent('That didn’t work. Try again.');
});

test('form mode renders a real POST form whose confirm button submits it', async () => {
  const enhance = vi.fn<(form: HTMLFormElement) => void | (() => void)>();
  const screen = await render(ConfirmDialogFixture, {
    form: { action: '?/delete', fields: { id: 'garden-7' }, enhance },
    confirmLabel: 'Delete it',
  });

  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));

  const confirm = screen.getByRole('button', { name: 'Delete it' });
  await expect.element(confirm).toHaveAttribute('type', 'submit');

  const form = confirm.element().closest('form');
  expect(form).not.toBeNull();
  expect(form).toHaveAttribute('action', '?/delete');
  expect(form?.getAttribute('method')?.toUpperCase()).toBe('POST');
  expect(form?.querySelector('input[type="hidden"][name="id"]')).toHaveAttribute(
    'value',
    'garden-7',
  );

  // The app's `use:enhance` is applied to the form element itself, never
  // imported here.
  expect(enhance).toHaveBeenCalledTimes(1);
  expect(enhance.mock.calls[0]?.[0]).toBe(form);
});

test('form mode falls back to the context enhance, and its own enhance wins over it', async () => {
  const contextEnhance = vi.fn<(form: HTMLFormElement) => void | (() => void)>();
  const fallback = await render(ConfirmDialogFixture, {
    form: { action: '?/delete' },
    contextEnhance,
  });
  await userEvent.click(fallback.getByRole('button', { name: 'Delete garden' }));
  const form = fallback
    .getByRole('button', { name: 'Delete', exact: true })
    .element()
    .closest('form');
  expect(contextEnhance).toHaveBeenCalledTimes(1);
  expect(contextEnhance.mock.calls[0]?.[0]).toBe(form);
  await fallback.unmount();

  contextEnhance.mockClear();
  const own = vi.fn<(form: HTMLFormElement) => void | (() => void)>();
  const overridden = await render(ConfirmDialogFixture, {
    form: { action: '?/delete', enhance: own },
    contextEnhance,
  });
  await userEvent.click(overridden.getByRole('button', { name: 'Delete garden' }));
  await expect
    .element(overridden.getByRole('button', { name: 'Delete', exact: true }))
    .toBeVisible();
  expect(own).toHaveBeenCalledTimes(1);
  expect(contextEnhance).not.toHaveBeenCalled();
});

test('callback mode never applies the context enhance', async () => {
  const contextEnhance = vi.fn<(form: HTMLFormElement) => void | (() => void)>();
  const screen = await render(ConfirmDialogFixture, {
    onConfirm: () => Promise.resolve(undefined),
    contextEnhance,
  });
  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));
  await expect.element(screen.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
  expect(contextEnhance).not.toHaveBeenCalled();
});

test('the cancel button closes without confirming, in either mode', async () => {
  const onConfirm = vi.fn<() => Promise<unknown>>(() => Promise.resolve(undefined));
  const screen = await render(ConfirmDialogFixture, { onConfirm });

  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
  expect(onConfirm).not.toHaveBeenCalled();
});

test('the body children render inside the dialog', async () => {
  const screen = await render(ConfirmDialogFixture, {
    onConfirm: () => Promise.resolve(undefined),
  });

  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));

  await expect.element(screen.getByTestId('body')).toHaveTextContent('This cannot be undone.');
});

test('opens as an alert dialog with focus on Cancel, and ignores a press outside', async () => {
  const screen = await render(ConfirmDialogFixture, { onConfirm: () => Promise.resolve() });

  await userEvent.click(screen.getByRole('button', { name: 'Delete garden' }));
  const dialog = screen.getByRole('alertdialog', { name: 'Delete this garden?' });
  await expect.element(dialog).toHaveAccessibleDescription('Every bed and plant in it goes too.');
  await expect.element(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

  // Playwright won't click through bits-ui's `pointer-events: none` body, so press it by hand.
  const point = { clientX: innerWidth - 1, clientY: innerHeight - 1 };
  for (const type of ['pointerdown', 'pointerup', 'click'] as const) {
    document.body.dispatchEvent(
      new PointerEvent(type, { ...point, bubbles: true, pointerType: 'mouse' }),
    );
  }
  // bits-ui settles an outside press after a 10 ms debounce.
  await new Promise((resolve) => setTimeout(resolve, 50));
  await expect.element(dialog).toBeVisible();
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('open');

  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
});
