import { afterEach, expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import DirectionFixture from './fixtures/DirectionFixture.svelte';
import { instanceOf } from '../dom.ts';

afterEach(() => {
  document.documentElement.removeAttribute('dir');
});

const pressLeft = async (screen: Awaited<ReturnType<typeof render>>): Promise<string | null> => {
  const slider = screen.getByRole('slider', { name: 'Inside' });
  instanceOf(slider.element(), HTMLElement).focus();
  await userEvent.keyboard('{ArrowLeft}');
  return slider.element().getAttribute('aria-valuenow');
};

test('under an rtl provider, ArrowLeft moves a slider forward', async () => {
  const screen = await render(DirectionFixture, { dir: 'rtl' });

  expect(await pressLeft(screen)).toBe('6');
});

test('an ltr provider overrides an rtl document', async () => {
  document.documentElement.dir = 'rtl';
  const screen = await render(DirectionFixture, { dir: 'ltr' });

  expect(await pressLeft(screen)).toBe('4');
});

test('with no provider, a component follows the document’s direction', async () => {
  document.documentElement.dir = 'rtl';
  const screen = await render(DirectionFixture, {});

  expect(await pressLeft(screen)).toBe('6');
});
