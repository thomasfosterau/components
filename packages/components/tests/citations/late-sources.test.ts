import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import Harness from './fixtures/LateSourcesHarness.svelte';

test('lists rendered before their sources fill in, and grow when more register', async () => {
  const screen = await render(Harness);

  await expect.element(screen.getByText(/Flora of New South Wales/)).toBeInTheDocument();
  await expect.element(screen.getByText('The fruit is a hip.')).toBeInTheDocument();

  await screen.rerender({ more: true });
  await expect.element(screen.getByText(/A revision of Rosa section Caninae/)).toBeInTheDocument();
  await expect.element(screen.getByText('Strictly, prickles.')).toBeInTheDocument();
  await expect.element(screen.getByRole('link', { name: /Footnote 2/ })).toBeInTheDocument();
});
