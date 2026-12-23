import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import type { CloseReason } from '../../src/lib/feedback/dismissal.ts';
import DialogLayersFixture from './fixtures/DialogLayersFixture.svelte';
import { instanceOf } from '../dom.ts';
import { elapse, settled } from '../timing.ts';

type Props = {
  onCloseRequest?: (reason: CloseReason) => boolean;
  onAction?: (signal: AbortSignal) => void;
};

const open = async (props: Props = {}) => {
  const screen = await render(DialogLayersFixture, props);
  const trigger = instanceOf(
    screen.getByRole('button', { name: 'Open' }).element(),
    HTMLButtonElement,
  );
  await userEvent.click(trigger);
  const locator = screen.getByRole('dialog', { name: 'Move plant' });
  await expect.element(locator).toBeVisible();
  await settled();
  return { screen, trigger, dialog: instanceOf(locator.element(), HTMLDialogElement) };
};

/** A press on the dialog element: where a press on `::backdrop` goes too. */
const press = (dialog: HTMLElement, type: string, where: 'inside' | 'beside'): void => {
  const box = dialog.getBoundingClientRect();
  const clientX = where === 'inside' ? box.left + 2 : box.left - 2;
  dialog.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX, clientY: box.top + 2 }),
  );
};

test('the page behind a modal dialog takes no focus, and gets it back after', async () => {
  const { screen, trigger, dialog } = await open();

  trigger.focus();
  expect(dialog.contains(document.activeElement)).toBe(true);

  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByTestId('state')).toHaveTextContent('closed');
  expect(document.activeElement).toBe(trigger);
});

test('a press on the backdrop closes it, but not one that began in the dialog', async () => {
  const onCloseRequest = vi.fn<(reason: CloseReason) => boolean>(() => true);
  const { screen, dialog } = await open({ onCloseRequest });

  press(dialog, 'pointerdown', 'inside');
  press(dialog, 'click', 'beside');
  press(dialog, 'pointerdown', 'beside');
  press(dialog, 'click', 'inside');
  expect(onCloseRequest).not.toHaveBeenCalled();

  press(dialog, 'pointerdown', 'beside');
  press(dialog, 'click', 'beside');
  expect(onCloseRequest).toHaveBeenCalledExactlyOnceWith('outside-press');
  await expect.element(screen.getByTestId('state')).toHaveTextContent('closed');
});

test('a close request that is not a key press asks as Escape does', async () => {
  const onCloseRequest = vi.fn<(reason: CloseReason) => boolean>(() => false);
  const { screen, dialog } = await open({ onCloseRequest });

  dialog.dispatchEvent(new Event('cancel', { cancelable: true }));

  expect(onCloseRequest).toHaveBeenCalledExactlyOnceWith('escape-key');
  await settled();
  await expect.element(screen.getByTestId('state')).toHaveTextContent('open');
  expect(dialog.open).toBe(true);
});

test('a form with method="dialog" closes it', async () => {
  const { screen } = await open();

  await userEvent.click(screen.getByRole('button', { name: 'Done' }));

  await expect.element(screen.getByTestId('state')).toHaveTextContent('closed');
  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
});

test('a bits-ui listbox in it can be pressed, and Escape closes the listbox alone', async () => {
  const { screen } = await open();
  const season = screen.getByRole('combobox', { name: 'Season' });

  await userEvent.click(season);
  await userEvent.click(screen.getByRole('option', { name: 'Autumn' }));
  await expect.element(season).toHaveTextContent('Autumn');

  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  await expect.element(screen.getByTestId('state')).toHaveTextContent('open');
});

test('toasts come into the dialog, where they can be pressed, and go back after', async () => {
  const onAction = vi.fn<(signal: AbortSignal) => void>();
  const screen = await render(DialogLayersFixture, { onAction });
  const region = screen.getByRole('region', { name: 'Notifications' }).element();
  const home = region.parentElement;
  await userEvent.click(screen.getByRole('button', { name: 'Push an action toast' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open', exact: true }));
  const dialog = screen.getByRole('dialog', { name: 'Move plant' });
  await expect.element(dialog).toBeVisible();

  // Not a script click: the pointer reaches it only if it is over the dialog and not inert.
  await userEvent.click(screen.getByRole('button', { name: /^Undo/u }));
  expect(onAction).toHaveBeenCalledOnce();
  await expect.element(screen.getByTestId('state')).toHaveTextContent('open');

  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  expect(region.parentElement).toBe(home);
  await expect.element(region).toBeVisible();
});

test('opened from a menu, it leaves the page scrolling once closed', async () => {
  const screen = await render(DialogLayersFixture, {});
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move plant' }));
  await expect.element(screen.getByRole('dialog', { name: 'Move plant' })).toBeVisible();
  // bits-ui lets go of its own scroll lock a moment after the menu closes.
  await elapse(100);
  expect(getComputedStyle(document.documentElement).overflowY).toBe('hidden');

  await userEvent.keyboard('{Escape}');

  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  expect(getComputedStyle(document.documentElement).overflowY).toBe('visible');
  expect(getComputedStyle(document.body).overflowY).toBe('visible');
});

test('removed while open, it gives the page back', async () => {
  const { screen, trigger } = await open();

  await userEvent.click(screen.getByRole('button', { name: 'Remove' }));

  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
  await expect.poll(() => document.activeElement).toBe(trigger);
  expect(document.documentElement.style.overflow).toBe('');
});
