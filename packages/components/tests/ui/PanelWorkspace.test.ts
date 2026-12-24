import { expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import PanelWorkspaceFixture from './fixtures/PanelWorkspaceFixture.svelte';

type Screen = Awaited<ReturnType<typeof render>>;

const openMenu = async (screen: Screen): Promise<void> => {
  await userEvent.click(screen.getByRole('button', { name: 'Window' }));
  await expect.element(screen.getByRole('menu')).toBeVisible();
};

const panelRect = (screen: Screen, name: string): DOMRect =>
  screen.getByRole('dialog', { name }).element().getBoundingClientRect();

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test('the Window menu lists the open panels, and choosing one brings it to the front with focus', async () => {
  const screen = await render(PanelWorkspaceFixture);
  await expect.element(screen.getByRole('region', { name: 'Garden plan' })).toBeInTheDocument();

  await openMenu(screen);
  const items = screen.getByRole('menuitemradio');
  await expect.element(items.nth(0)).toHaveAccessibleName('Layers');
  await expect.element(items.nth(1)).toHaveAccessibleName('Legend');
  await expect.element(items.nth(2)).toHaveAccessibleName('Plants');
  await expect.element(items.nth(2)).toHaveAttribute('aria-checked', 'true');

  await userEvent.click(items.nth(0));
  await expect.element(screen.getByRole('button', { name: 'Roads' })).toHaveFocus();
  const layers = Number(screen.getByRole('dialog', { name: 'Layers' }).element().style.zIndex);
  const plants = Number(screen.getByRole('dialog', { name: 'Plants' }).element().style.zIndex);
  expect(layers).toBeGreaterThan(plants);
});

test('Tile lays the panels out inside the area without overlap, and Cascade stacks them', async () => {
  const screen = await render(PanelWorkspaceFixture);
  await openMenu(screen);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Tile' }));

  const area = screen
    .getByRole('region', { name: 'Garden plan' })
    .element()
    .getBoundingClientRect();
  await expect
    .poll(() => overlaps(panelRect(screen, 'Layers'), panelRect(screen, 'Legend')))
    .toBe(false);
  const rects = ['Layers', 'Legend', 'Plants'].map((name) => panelRect(screen, name));
  for (const [i, a] of rects.entries()) {
    expect(a.right).toBeLessThanOrEqual(area.right);
    expect(a.bottom).toBeLessThanOrEqual(area.bottom);
    for (const b of rects.slice(i + 1)) {
      expect(overlaps(a, b)).toBe(false);
    }
  }

  await openMenu(screen);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Cascade' }));
  await expect
    .poll(() => panelRect(screen, 'Legend').left - panelRect(screen, 'Layers').left)
    .toBe(28);
  expect(panelRect(screen, 'Plants').top - panelRect(screen, 'Legend').top).toBe(28);
});

test('a minimised panel goes to the tray with focus, and its restore button brings it back', async () => {
  const screen = await render(PanelWorkspaceFixture);
  const plants = screen.getByRole('dialog', { name: 'Plants' });
  await userEvent.click(plants.getByRole('button', { name: 'Minimise' }));

  await expect.element(plants).not.toBeInTheDocument();
  const tray = screen.getByRole('toolbar', { name: 'Minimised panels' });
  const restore = tray.getByRole('button', { name: 'Restore Plants' });
  await expect.element(restore).toHaveFocus();

  await openMenu(screen);
  await expect.element(screen.getByRole('menuitemradio', { name: 'Plants' })).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');

  await userEvent.click(restore);
  await expect.element(screen.getByRole('button', { name: 'Basil' })).toHaveFocus();
  await expect.element(tray).not.toBeInTheDocument();
});

test('Close all closes every panel', async () => {
  const screen = await render(PanelWorkspaceFixture);
  await openMenu(screen);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Close all' }));
  await expect.element(screen.getByRole('dialog')).not.toBeInTheDocument();
});
