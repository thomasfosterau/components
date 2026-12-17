/**
 * Forced-colours mode (Windows High Contrast) repaints colours and drops
 * box shadows, so focus and selection drawn only with them disappear. These
 * tests emulate `forced-colors: active` and read the computed style.
 */

import { afterEach, expect, test } from 'vite-plus/test';
import { cdp, userEvent } from 'vite-plus/test/browser';
import type { CDPSession } from 'vite-plus/test/browser-playwright';
import { render } from 'vitest-browser-svelte';
import ForcedColorsFixture from './fixtures/ForcedColorsFixture.svelte';

/** `cdp()` is typed without the Playwright provider's `send`, which this suite runs on. */
const playwrightSession = (session: object): session is CDPSession => 'send' in session;

const forceColours = async (active: boolean): Promise<void> => {
  const session = cdp();
  if (!playwrightSession(session)) throw new Error('This suite needs the Playwright provider');
  await session.send('Emulation.setEmulatedMedia', {
    features: active ? [{ name: 'forced-colors', value: 'active' }] : [],
  });
};

afterEach(async () => {
  await forceColours(false);
});

const outlined = (element: Element | null): boolean => {
  if (element === null) return false;
  const style = getComputedStyle(element);
  return style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) > 0;
};

test('a focused date segment keeps an outline', async () => {
  await forceColours(true);
  const screen = await render(ForcedColorsFixture, {});
  const day = screen.getByRole('spinbutton', { name: /day/i });
  await day.click();
  await expect.element(day).toHaveFocus();
  expect(outlined(day.element())).toBe(true);
});

test('a focused splitter handle keeps an outline', async () => {
  await forceColours(true);
  const screen = await render(ForcedColorsFixture, {});
  const handle = screen.getByRole('separator', { name: 'Resize panes' });
  handle.element().focus({ focusVisible: true });
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(handle).toHaveFocus();
  expect(outlined(handle.element())).toBe(true);
});

test('swatches keep their own colours and the chosen one a system-colour edge', async () => {
  await forceColours(true);
  const screen = await render(ForcedColorsFixture, {});
  const moss = screen.getByRole('radio', { name: 'Moss green' }).element();
  const rust = screen.getByRole('radio', { name: 'Rust' }).element();
  expect(getComputedStyle(moss).backgroundColor).not.toBe(getComputedStyle(rust).backgroundColor);
  expect(getComputedStyle(moss).borderTopWidth).toBe('2px');
  expect(getComputedStyle(rust).borderTopWidth).not.toBe('2px');
});

test('the checked choice card has a wider border than the others', async () => {
  await forceColours(true);
  const screen = await render(ForcedColorsFixture, {});
  const card = (name: string): Element | null =>
    screen.getByRole('radio', { name, exact: true }).element().closest('label');
  expect(getComputedStyle(card('Free')!).borderTopWidth).toBe('2px');
  expect(getComputedStyle(card('Pro')!).borderTopWidth).not.toBe('2px');
});
