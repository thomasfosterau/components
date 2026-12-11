/**
 * `Dialog` — the modal contract that is bits-ui's, asserted here because it is
 * what a call site is promised: a named and described `dialog`, a focus trap,
 * Escape, and focus back on the trigger afterwards. Real key presses in
 * Chromium; a DOM shim models none of this faithfully.
 */

import { expect, test, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import type { CloseReason } from '../../src/lib/feedback/dismissal.ts';
import DialogFixture from './fixtures/DialogFixture.svelte';
import NestedDialogFixture from './fixtures/NestedDialogFixture.svelte';

test('starts closed, rendering only the trigger', async () => {
  const screen = await render(DialogFixture);

  await expect.element(screen.getByRole('button', { name: 'Move plant' })).toBeInTheDocument();
  expect(screen.getByRole('dialog').elements()).toHaveLength(0);
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
});

test('the trigger opens a dialog named by the title and described by the description', async () => {
  const screen = await render(DialogFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));

  const dialog = screen.getByRole('dialog');
  await expect.element(dialog).toHaveAccessibleName('Move this plant?');
  await expect.element(dialog).toHaveAccessibleDescription('It keeps its history.');
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('open');

  // The name and the description are RELATIONSHIPS, not copies of the text:
  // the ids point at the rendered title and description elements.
  const element = dialog.element();
  const labelledBy = element.getAttribute('aria-labelledby');
  const describedBy = element.getAttribute('aria-describedby');
  expect(labelledBy).not.toBeNull();
  expect(describedBy).not.toBeNull();
  expect(document.getElementById(labelledBy ?? '')).toHaveTextContent('Move this plant?');
  expect(document.getElementById(describedBy ?? '')).toHaveTextContent('It keeps its history.');
});

test('Tab cycles within the dialog and never escapes it', async () => {
  const screen = await render(DialogFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  const dialog = screen.getByRole('dialog').element();

  for (let press = 0; press < 6; press += 1) {
    await userEvent.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
  }
});

test('Escape closes it and returns focus to the trigger', async () => {
  const screen = await render(DialogFixture);

  const trigger = screen.getByRole('button', { name: 'Move plant' });
  await userEvent.click(trigger);
  await expect.element(screen.getByRole('dialog')).toBeInTheDocument();

  await userEvent.keyboard('{Escape}');

  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
  expect(screen.getByRole('dialog').elements()).toHaveLength(0);
  await expect.element(trigger).toHaveFocus();
});

test('the actions snippet closes through its close callback', async () => {
  const screen = await render(DialogFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
  expect(screen.getByRole('dialog').elements()).toHaveLength(0);
});

test('the corner close button is labelled, and its label is a prop', async () => {
  const screen = await render(DialogFixture, { closeLabel: 'Close the mover' });

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  await userEvent.click(screen.getByRole('button', { name: 'Close the mover' }));

  expect(screen.getByRole('dialog').elements()).toHaveLength(0);
});

test('opens from a bound `open`, and carries no description when given none', async () => {
  const screen = await render(DialogFixture, { open: true, withDescription: false });

  const dialog = screen.getByRole('dialog');
  await expect.element(dialog).toHaveAccessibleName('Move this plant?');
  expect(dialog.element().getAttribute('aria-describedby')).toBeNull();
});

/** Press outside the panel by hand: Playwright won't click through bits-ui's `pointer-events: none` body. */
const pressOutside = async (): Promise<void> => {
  const point = { clientX: innerWidth - 1, clientY: innerHeight - 1 };
  for (const type of ['pointerdown', 'pointerup', 'click'] as const) {
    document.body.dispatchEvent(
      new PointerEvent(type, { ...point, bubbles: true, cancelable: true, pointerType: 'mouse' }),
    );
  }
  // bits-ui settles an outside press after a 10 ms debounce.
  await new Promise((resolve) => setTimeout(resolve, 50));
};

test('onCloseRequest hears each reason, and false keeps the dialog open', async () => {
  const onCloseRequest = vi.fn<(reason: CloseReason) => boolean>(() => false);
  const screen = await render(DialogFixture, { onCloseRequest });

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  await pressOutside();

  expect(onCloseRequest.mock.calls.map(([reason]) => reason)).toEqual([
    'escape-key',
    'close-button',
    'outside-press',
  ]);
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('open');
});

test('an accepted request closes it', async () => {
  const onCloseRequest = vi.fn<(reason: CloseReason) => boolean>(() => true);
  const screen = await render(DialogFixture, { onCloseRequest });

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  await pressOutside();

  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
  expect(onCloseRequest).toHaveBeenCalledWith('outside-press');
});

test('an Escape that ends IME composition does not close it', async () => {
  const screen = await render(DialogFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      isComposing: true,
      bubbles: true,
      cancelable: true,
    }),
  );
  await new Promise((resolve) => setTimeout(resolve, 50));

  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('open');
});

test('Escape closes only the top dialog, and a refusal there does not close the one below', async () => {
  let refuse = true;
  const screen = await render(NestedDialogFixture, { innerRequest: () => !refuse });

  await userEvent.click(screen.getByRole('button', { name: 'Open outer' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open inner' }));
  await expect.element(screen.getByTestId('state')).toHaveTextContent('outer inner');

  await userEvent.keyboard('{Escape}');
  await new Promise((resolve) => setTimeout(resolve, 50));
  await expect.element(screen.getByTestId('state')).toHaveTextContent('outer inner');

  refuse = false;
  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByTestId('state')).toHaveTextContent(/^outer\s*$/u);
});

test('closeOnOutsidePress={false}: a press outside leaves it open and is not a request', async () => {
  const onCloseRequest = vi.fn<(reason: CloseReason) => boolean>(() => true);
  const screen = await render(DialogFixture, { onCloseRequest, closeOnOutsidePress: false });

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  await pressOutside();

  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('open');
  expect(onCloseRequest).not.toHaveBeenCalled();
});

test('modal="trap-focus": focus stays inside, but the page behind takes presses', async () => {
  const screen = await render(DialogFixture, { modal: 'trap-focus' });

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  const dialog = screen.getByRole('dialog', { name: 'Move this plant?' });
  await expect.element(dialog).not.toHaveAttribute('aria-modal');

  for (let step = 0; step < 6; step++) {
    await userEvent.keyboard('{Tab}');
    expect(dialog.element().contains(document.activeElement)).toBe(true);
  }

  await userEvent.click(screen.getByRole('button', { name: /^Outside/u }));
  await expect.element(screen.getByRole('button', { name: 'Outside (1)' })).toBeInTheDocument();
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('open');
});

test('modal={false}: focus leaving for another element asks to close it', async () => {
  const onCloseRequest = vi.fn<(reason: CloseReason) => boolean>(() => true);
  const screen = await render(DialogFixture, { modal: false, onCloseRequest });

  await userEvent.click(screen.getByRole('button', { name: 'Move plant' }));
  await expect.element(screen.getByRole('dialog')).not.toHaveAttribute('aria-modal');
  await userEvent.click(screen.getByRole('textbox', { name: 'Note' }));
  expect(onCloseRequest).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole('button', { name: /^Outside/u }));

  expect(onCloseRequest).toHaveBeenCalledWith('focus-out');
  await expect.element(screen.getByTestId('open-state')).toHaveTextContent('closed');
});

test('a nested dialog marks itself, and the one below it, for styling', async () => {
  const screen = await render(NestedDialogFixture, {});

  await userEvent.click(screen.getByRole('button', { name: 'Open outer' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open inner' }));

  const outer = screen.getByRole('dialog', { name: 'Outer' });
  const inner = screen.getByRole('dialog', { name: 'Inner' });
  await expect.element(outer).toHaveAttribute('data-nested-open');
  await expect.element(inner).toHaveAttribute('data-nested');
  await expect.element(outer).not.toHaveAttribute('data-nested');
});
