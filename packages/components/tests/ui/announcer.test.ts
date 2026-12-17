import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import AnnouncerFixture from './fixtures/AnnouncerFixture.svelte';

test('the same message said twice changes the live region twice', async () => {
  const screen = await render(AnnouncerFixture, { text: 'Column full' });
  const region = screen.getByRole('status');
  await expect.element(region).toHaveAttribute('aria-live', 'polite');
  await expect.element(region).toHaveAttribute('aria-atomic', 'true');
  const writes: string[] = [];
  const observer = new MutationObserver(() => writes.push(region.element().textContent ?? ''));
  observer.observe(region.element(), { childList: true, characterData: true, subtree: true });

  await userEvent.click(screen.getByRole('button', { name: 'Say' }));
  await userEvent.click(screen.getByRole('button', { name: 'Say' }));

  await expect.poll(() => writes.filter((text) => text.trim() === 'Column full')).toHaveLength(2);
  observer.disconnect();
});
