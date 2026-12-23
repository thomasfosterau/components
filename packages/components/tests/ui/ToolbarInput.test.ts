/**
 * `ToolbarInput` and the toolbar's own keys: the caret keeps the arrows
 * until it reaches the edge they point to, a menu trigger in a vertical
 * toolbar leaves ↑ / ↓ to the toolbar, and disabled controls stay in the
 * arrow-key order.
 */

import { page, userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import ToolbarInputFixture from './fixtures/ToolbarInputFixture.svelte';
import { instanceOf } from '../dom.ts';

const field = () => page.getByRole('textbox', { name: 'Find' });
const focus = (name: string): void =>
  instanceOf(page.getByRole('button', { name, exact: true }).element(), HTMLElement).focus();

test('reached by an arrow, the field selects its text; → leaves it only from the end', async () => {
  await render(ToolbarInputFixture, {});

  focus('Back');
  await userEvent.keyboard('{ArrowRight}');
  const input = instanceOf(field().element(), HTMLInputElement);
  await expect.element(field()).toHaveFocus();
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, 5]);

  await userEvent.keyboard('{Home}{ArrowRight}');
  await expect.element(field()).toHaveFocus();
  expect(input.selectionStart).toBe(1);
  await userEvent.keyboard('{End}{ArrowRight}');
  await expect.element(page.getByRole('button', { name: 'Insert' })).toHaveFocus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(field()).toHaveFocus();
});

test('← leaves the field only from the start, and RTL mirrors both', async () => {
  await render(ToolbarInputFixture, { dir: 'rtl' });

  instanceOf(field().element(), HTMLInputElement).focus();
  instanceOf(field().element(), HTMLInputElement).setSelectionRange(5, 5);
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(field()).toHaveFocus();
  instanceOf(field().element(), HTMLInputElement).setSelectionRange(0, 0);
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(page.getByRole('button', { name: 'Back' })).toHaveFocus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(field()).toHaveFocus();
});

test('typing edits the field', async () => {
  await render(ToolbarInputFixture, {});

  await userEvent.click(field());
  await userEvent.keyboard('{End} red');
  await expect.element(page.getByTestId('state')).toHaveTextContent('roses red|');
});

test('vertical: a menu trigger leaves ↓ to the toolbar and opens with Enter', async () => {
  await render(ToolbarInputFixture, { orientation: 'vertical' });

  focus('Insert');
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(page.getByRole('button', { name: 'Bold' })).toHaveFocus();
  await expect.poll(() => page.getByRole('menu').elements()).toHaveLength(0);

  focus('Insert');
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByRole('menu', { name: 'Insert' })).toBeVisible();
});

test('a disabled toggle and a disabled toolbar keep their controls in the arrow order, inert', async () => {
  const screen = await render(ToolbarInputFixture, {});

  await page.getByRole('button', { name: 'Bold' }).click();
  await userEvent.keyboard('{ArrowRight}');
  const italic = page.getByRole('button', { name: 'Italic' });
  await expect.element(italic).toHaveFocus();
  await expect.element(italic).toHaveAttribute('aria-disabled', 'true');
  await userEvent.keyboard(' ');
  await expect.element(page.getByTestId('state')).toHaveTextContent('roses|bold');

  await screen.rerender({ disabled: true });
  focus('Back');
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(field()).toHaveFocus();
  await expect.element(field()).toHaveAttribute('aria-disabled', 'true');
  await userEvent.keyboard('{End}x');
  await expect.element(page.getByTestId('state')).toHaveTextContent('roses|bold');
  await expect
    .element(page.getByRole('button', { name: 'Back' }))
    .toHaveAttribute('aria-disabled', 'true');
});
