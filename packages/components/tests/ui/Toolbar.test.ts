/**
 * `Toolbar` — one Tab stop, arrow keys across every control (buttons,
 * toggle sets, links), named controls and context-resolved links.
 */

import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import ToolbarDisabledFixture from './fixtures/ToolbarDisabledFixture.svelte';
import ToolbarFixture from './fixtures/ToolbarFixture.svelte';
import { instanceOf } from '../dom.ts';

test('a named toolbar that is one Tab stop', async () => {
  const screen = await render(ToolbarFixture, {});

  await expect
    .element(screen.getByRole('toolbar', { name: 'Formatting' }))
    .toHaveAttribute('aria-orientation', 'horizontal');
  await screen.getByRole('button', { name: 'Before' }).click();
  await userEvent.tab();
  await expect.element(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
  await userEvent.tab();
  await expect.element(screen.getByRole('button', { name: 'After' })).toHaveFocus();
});

test('→ moves across buttons, into the toggle sets and on to the link', async () => {
  const screen = await render(ToolbarFixture, {});

  instanceOf(screen.getByRole('button', { name: 'Undo' }).element(), HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(screen.getByRole('button', { name: 'Bold' })).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  await expect.element(screen.getByRole('radio', { name: 'Left' })).toHaveFocus();
  await userEvent.keyboard('{End}');
  await expect.element(screen.getByRole('link', { name: 'Help' })).toHaveFocus();
});

test('vertical: ↓ moves, → does not', async () => {
  const screen = await render(ToolbarFixture, { orientation: 'vertical' });

  instanceOf(screen.getByRole('button', { name: 'Undo' }).element(), HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(screen.getByRole('button', { name: 'Undo' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('button', { name: 'Bold' })).toHaveFocus();
});

test('toggle sets: a named group of pressed buttons, and a required radiogroup', async () => {
  const screen = await render(ToolbarFixture, {});

  const styles = screen.getByRole('group', { name: 'Text style' });
  await styles.getByRole('button', { name: 'Bold', pressed: false }).click();
  await expect
    .element(styles.getByRole('button', { name: 'Bold', pressed: true }))
    .toBeInTheDocument();

  const align = screen.getByRole('radiogroup', { name: 'Alignment' });
  await align.getByRole('radio', { name: 'Left' }).click();
  await expect
    .element(align.getByRole('radio', { name: 'Left' }))
    .toHaveAttribute('aria-checked', 'true');
  await align.getByRole('radio', { name: 'Centre' }).click();
  await expect.element(screen.getByTestId('state')).toHaveTextContent('bold|centre');
});

test('the separator runs across the toolbar; the link resolves through href()', async () => {
  const screen = await render(ToolbarFixture, {});

  await expect
    .element(screen.getByRole('separator'))
    .toHaveAttribute('aria-orientation', 'vertical');
  await expect
    .element(screen.getByRole('link', { name: 'Help' }))
    .toHaveAttribute('href', '/app/help');
});

test('vertical: ↓ runs through the toggle sets, which select only on Space and add no Tab stop', async () => {
  const screen = await render(ToolbarFixture, { orientation: 'vertical' });

  instanceOf(screen.getByRole('button', { name: 'Undo' }).element(), HTMLElement).focus();
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
  const centre = screen.getByRole('radio', { name: 'Centre' });
  await expect.element(centre).toHaveFocus();
  await expect.element(screen.getByTestId('state')).toHaveTextContent('|left');
  await userEvent.keyboard(' ');
  await expect.element(screen.getByTestId('state')).toHaveTextContent('|centre');

  await userEvent.tab();
  await expect.element(screen.getByRole('button', { name: 'After' })).toHaveFocus();
});

test('an arrow with a modifier does not move across the toolbar', async () => {
  const screen = await render(ToolbarFixture, {});

  const undo = screen.getByRole('button', { name: 'Undo' });
  instanceOf(undo.element(), HTMLElement).focus();
  for (const modifier of ['Alt', 'Control', 'Meta', 'Shift']) {
    await userEvent.keyboard(`{${modifier}>}{ArrowRight}{/${modifier}}`);
    await expect.element(undo).toHaveFocus();
  }
});

test('a disabled button stays in the arrow-key order, announced and inert, unless focusableWhenDisabled is off', async () => {
  const screen = await render(ToolbarDisabledFixture, {});

  instanceOf(screen.getByRole('button', { name: 'Undo' }).element(), HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  const redo = screen.getByRole('button', { name: 'Redo' });
  await expect.element(redo).toHaveFocus();
  await expect.element(redo).toHaveAttribute('aria-disabled', 'true');
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByTestId('clicks')).toHaveTextContent('0');

  await userEvent.keyboard('{ArrowRight}');
  await expect.element(screen.getByRole('button', { name: 'Cut' })).toHaveFocus();
  await expect.element(screen.getByRole('button', { name: 'Paste' })).toBeDisabled();
});
