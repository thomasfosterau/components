import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import MenuDropdownFixture from './fixtures/MenuDropdownFixture.svelte';
import MenuNavFixture from './fixtures/MenuNavFixture.svelte';

test('in nav mode the grouping is a real separator, not a styled line', async () => {
  const screen = await render(MenuNavFixture, {});

  const separator = screen.getByRole('separator');
  await expect.element(separator).toBeInTheDocument();
  expect(separator.element().parentElement?.tagName).toBe('LI');
});

test('in dropdown mode the separator comes from bits-ui inside a role="none" item', async () => {
  const screen = await render(MenuDropdownFixture, {});

  await userEvent.click(screen.getByRole('button', { name: 'Ada Lovelace' }));

  const separator = screen.getByRole('separator').element();
  expect(separator.parentElement?.getAttribute('role')).toBe('none');
});
