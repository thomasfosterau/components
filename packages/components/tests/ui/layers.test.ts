import { flushSync } from 'svelte';
import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import LayersFixture from './fixtures/LayersFixture.svelte';
import MenuLayersFixture from './fixtures/MenuLayersFixture.svelte';
import PopoverPairFixture from './fixtures/PopoverPairFixture.svelte';
import { instanceOf } from '../dom.ts';
import { outsidePressSettled, settled } from '../timing.ts';

const open = async (dialog = false) => {
  const screen = await render(LayersFixture, { dialog });
  const filters = screen.getByRole('button', { name: 'Filters' });
  await userEvent.click(filters);
  const panel = screen.getByRole('dialog', { name: 'Filters' });
  await expect.element(panel).toBeVisible();
  return { screen, filters, panel };
};

test('a tooltip inside an open popover leaves it open, and Escape closes one at a time', async () => {
  const { screen, filters, panel } = await open();

  await userEvent.hover(screen.getByRole('button', { name: 'Reset' }));
  await expect.element(screen.getByText('Removes every filter')).toBeVisible();
  await settled();
  await expect.element(panel).toBeVisible();

  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByText('Removes every filter')).not.toBeInTheDocument();
  await expect.element(panel).toBeVisible();

  await userEvent.keyboard('{Escape}');
  await expect.element(panel).not.toBeInTheDocument();
  await expect.element(filters).toHaveFocus();
});

test('a bits-ui listbox inside a popover opens over it, and Escape closes the listbox alone', async () => {
  const { screen, panel } = await open();

  await userEvent.click(screen.getByRole('combobox', { name: 'Season' }));
  // A click lands only on what is on top.
  await userEvent.click(screen.getByRole('option', { name: 'Autumn' }));
  await expect
    .element(screen.getByRole('combobox', { name: 'Season' }))
    .toHaveTextContent('Autumn');
  await expect.element(panel).toBeVisible();

  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  await expect.element(panel).toBeVisible();
});

test('a popover inside a dialog takes focus, and Escape or a press beside it closes the popover alone', async () => {
  const { screen, filters, panel } = await open(true);
  const dialog = screen.getByRole('dialog', { name: 'Observations' });
  await expect.poll(() => panel.element().contains(document.activeElement)).toBe(true);

  await userEvent.keyboard('{Escape}');
  await expect.element(panel).not.toBeInTheDocument();
  await expect.element(filters).toHaveFocus();
  await expect.element(dialog).toBeVisible();

  await userEvent.click(filters);
  await expect.element(panel).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Beside' }));
  await expect.element(panel).not.toBeInTheDocument();
  await outsidePressSettled();
  await expect.element(dialog).toBeVisible();
});

test('pressing the trigger of an open popover closes it', async () => {
  const { filters, panel } = await open();

  await userEvent.click(filters);

  await expect.element(panel).not.toBeInTheDocument();
  await settled();
  await expect.element(filters).toHaveAttribute('aria-expanded', 'false');
});

test('opening a second popover closes the first', async () => {
  const screen = await render(PopoverPairFixture, {});
  await userEvent.click(screen.getByRole('button', { name: 'First' }));
  await expect.element(screen.getByRole('dialog', { name: 'First' })).toBeVisible();

  instanceOf(screen.getByRole('button', { name: 'Second' }).element(), HTMLElement).click();

  await expect.element(screen.getByRole('dialog', { name: 'Second' })).toBeVisible();
  await expect.element(screen.getByRole('dialog', { name: 'First' })).not.toBeInTheDocument();
});

test('a binding that refuses to close keeps the popover open', async () => {
  const screen = await render(PopoverPairFixture, { sticky: true });
  await userEvent.click(screen.getByRole('button', { name: 'First' }));
  const panel = screen.getByRole('dialog', { name: 'First' });
  await expect.element(panel).toBeVisible();

  await userEvent.click(document.body, { position: { x: 390, y: 5 } });
  await settled();
  flushSync();

  await expect.element(panel).toBeVisible();
});

test('a popover opens beside its trigger, at the offset asked for', async () => {
  const { filters, panel } = await open();
  await settled();

  const from = filters.element().getBoundingClientRect();
  expect(panel.element().getBoundingClientRect().top).toBeCloseTo(from.bottom + 8, 0);
});

test('a menu and its submenu open over anything on the page', async () => {
  const cover = document.createElement('div');
  Object.assign(cover.style, { position: 'fixed', inset: '0', zIndex: '2147483647' });
  const onSelect = vi.fn<() => void>();
  const screen = await render(MenuLayersFixture, { onSelect });
  await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
  document.body.append(cover);

  try {
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bed 1' }));
  } finally {
    cover.remove();
  }

  expect(onSelect).toHaveBeenCalledOnce();
});
