import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import { createTipStore, memoryTipStorage } from '../../src/lib/tips/tip-store.svelte.ts';
import type { TipConfig } from '../../src/lib/tips/types.ts';
import TourFixture from './fixtures/TourFixture.svelte';

const setup = (overrides: Partial<TipConfig> = {}) => {
  const store = createTipStore({ storage: memoryTipStorage() });
  const config: TipConfig = { id: 'first-run', title: 'Getting started', ...overrides };
  store.register(config);
  return { store, config };
};

test('starts on step 1, a dialog named by its title and described by its position, focus on Next', async () => {
  const screen = await render(TourFixture, setup());

  const dialog = screen.getByRole('dialog', { name: 'Your gardens' });
  await expect
    .element(dialog)
    .toHaveAccessibleDescription(/Every garden you keep is listed here\. Step 1 of 3/);
  await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Back' }).elements()).toHaveLength(0);
});

test('Next and Back move between steps', async () => {
  const screen = await render(TourFixture, setup());

  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await expect
    .element(screen.getByRole('dialog', { name: 'Add a plant' }))
    .toHaveAccessibleDescription(/Step 2 of 3/);
  await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  await expect.element(screen.getByRole('dialog', { name: 'Your gardens' })).toBeInTheDocument();
});

test('Done completes the tour in the store, and it does not start again', async () => {
  const onEnd = vi.fn<(reason: 'completed' | 'dismissed') => void>();
  const { store, config } = setup();
  const screen = await render(TourFixture, { store, config, onEnd });

  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await userEvent.click(screen.getByRole('button', { name: 'Done' }));

  expect(store.getState('first-run').status).toBe('completed');
  expect(onEnd).toHaveBeenCalledWith('completed');
  expect(screen.getByRole('dialog').elements()).toHaveLength(0);
  await screen.unmount();

  const again = await render(TourFixture, { store, config });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(again.getByRole('dialog').elements()).toHaveLength(0);
});

test('Escape skips the tour', async () => {
  const onEnd = vi.fn<(reason: 'completed' | 'dismissed') => void>();
  const { store, config } = setup();
  const screen = await render(TourFixture, { store, config, onEnd });
  await expect.element(screen.getByRole('dialog', { name: 'Your gardens' })).toBeInTheDocument();

  await userEvent.keyboard('{Escape}');

  expect(store.getState('first-run').status).toBe('dismissed');
  expect(onEnd).toHaveBeenCalledWith('dismissed');
  expect(screen.getByRole('dialog').elements()).toHaveLength(0);
});

test('a step whose anchor is not mounted is skipped and not counted', async () => {
  const screen = await render(TourFixture, { ...setup(), withPlan: false });

  await expect
    .element(screen.getByRole('dialog', { name: 'Your gardens' }))
    .toHaveAccessibleDescription(/Step 1 of 2/);
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  await expect.element(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
});

test('a false rule keeps the tour from starting; resetAll lets it run again', async () => {
  let allowed = false;
  const { store, config } = setup({ rules: [{ id: 'ready', evaluate: () => allowed }] });
  const first = await render(TourFixture, { store, config });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(first.getByRole('dialog').elements()).toHaveLength(0);
  await first.unmount();

  allowed = true;
  store.resetAll();
  const second = await render(TourFixture, { store, config });
  await expect.element(second.getByRole('dialog', { name: 'Your gardens' })).toBeInTheDocument();
});
