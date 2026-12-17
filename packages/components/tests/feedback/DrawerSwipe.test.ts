/**
 * `Drawer` swipe-to-dismiss: a finger moving toward the drawer's edge drags
 * it and, released far enough or fast enough, asks to close with `'swipe'`.
 * Integration tests over dispatched touch `PointerEvent`s.
 */

import { page } from 'vite-plus/test/browser';
import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import type { DrawerSide } from '../../src/lib/feedback/sizes.ts';
import { swipeDismisses, swipeDirection, WINDOW } from '../../src/lib/feedback/drawer-swipe.ts';
import { elapse } from '../timing.ts';
import DrawerFixture from './fixtures/DrawerFixture.svelte';

beforeEach(() => {
  // A synthetic pointer isn't active, so the real capture would throw.
  vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.dir = '';
});

interface Point {
  readonly x: number;
  readonly y: number;
}

const pointer = (type: string, target: Element, at: Point, pointerType = 'touch'): void => {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 7,
      pointerType,
      isPrimary: true,
      clientX: at.x,
      clientY: at.y,
    }),
  );
};

/** Move a finger from `from` by `(dx, dy)` in `steps` moves, then lift it. */
const swipe = (
  target: Element,
  from: Point,
  dx: number,
  dy: number,
  pointerType = 'touch',
  steps = 5,
): void => {
  pointer('pointerdown', target, from, pointerType);
  for (let step = 1; step <= steps; step += 1) {
    pointer(
      'pointermove',
      target,
      { x: from.x + (dx * step) / steps, y: from.y + (dy * step) / steps },
      pointerType,
    );
  }
  pointer('pointerup', target, { x: from.x + dx, y: from.y + dy }, pointerType);
};

const centre = (element: Element): Point => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

const openDrawer = async (
  props: { side?: DrawerSide; swipeable?: boolean; refuse?: boolean } = {},
) => {
  const screen = await render(DrawerFixture, props);
  await screen.getByRole('button', { name: 'Filters' }).click();
  const dialog = page.getByRole('dialog', { name: 'Filters' });
  await expect.element(dialog).toBeVisible();
  return { screen, dialog, panel: dialog.element() };
};

test('swiping an end drawer toward its edge past half its width closes it, with reason swipe', async () => {
  const { screen, dialog, panel } = await openDrawer();

  swipe(panel, centre(panel), panel.getBoundingClientRect().width * 0.7, 0);

  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(screen.getByTestId('reasons')).toHaveTextContent('swipe');
});

test('the panel follows the finger, and springs back from a short swipe', async () => {
  const { screen, panel } = await openDrawer();
  const from = centre(panel);

  pointer('pointerdown', panel, from);
  pointer('pointermove', panel, { x: from.x + 20, y: from.y });
  pointer('pointermove', panel, { x: from.x + 30, y: from.y });
  expect(panel.style.translate).toBe('30px');
  expect(panel.hasAttribute('data-swiping')).toBe(true);
  // Held still past the speed window (measured on the events' timestamps), so the release is not a flick.
  await elapse(WINDOW * 1.5);
  pointer('pointerup', panel, { x: from.x + 30, y: from.y });

  expect(panel.style.translate).toBe('');
  expect(panel.hasAttribute('data-swiping')).toBe(false);
  await expect.element(screen.getByTestId('open')).toHaveTextContent('true');
  await expect.element(screen.getByTestId('reasons')).toHaveTextContent('');
});

test('a move away from the edge, or mostly across it, is not a swipe', async () => {
  const { screen, panel } = await openDrawer();
  const width = panel.getBoundingClientRect().width;

  swipe(panel, centre(panel), -width * 0.7, 0);
  swipe(panel, centre(panel), 10, 200);

  expect(panel.style.translate).toBe('');
  await expect.element(screen.getByTestId('open')).toHaveTextContent('true');
});

test('mouse and pen never drag, and swipeable={false} turns it off', async () => {
  const mouse = await openDrawer();
  const width = mouse.panel.getBoundingClientRect().width;
  swipe(mouse.panel, centre(mouse.panel), width * 0.7, 0, 'mouse');
  swipe(mouse.panel, centre(mouse.panel), width * 0.7, 0, 'pen');
  await expect.element(mouse.screen.getByTestId('open')).toHaveTextContent('true');
  await mouse.screen.unmount();

  const off = await openDrawer({ swipeable: false });
  swipe(off.panel, centre(off.panel), width * 0.7, 0);
  await expect.element(off.screen.getByTestId('open')).toHaveTextContent('true');
});

test('a touch that starts on a form control never swipes', async () => {
  const { screen, panel } = await openDrawer();
  const input = screen.getByRole('textbox', { name: 'Colour' }).element();

  swipe(input, centre(input), panel.getBoundingClientRect().width * 0.7, 0);

  await expect.element(screen.getByTestId('open')).toHaveTextContent('true');
});

test('onCloseRequest can refuse a swipe, which springs back', async () => {
  const { screen, panel } = await openDrawer({ refuse: true });

  swipe(panel, centre(panel), panel.getBoundingClientRect().width * 0.7, 0);

  await expect.element(screen.getByTestId('reasons')).toHaveTextContent('swipe');
  await expect.element(screen.getByTestId('open')).toHaveTextContent('true');
  expect(panel.style.translate).toBe('');
});

test('a start drawer under RTL swipes toward the right', async () => {
  document.documentElement.dir = 'rtl';
  const { screen, panel } = await openDrawer({ side: 'start' });
  const width = panel.getBoundingClientRect().width;

  swipe(panel, centre(panel), -width * 0.7, 0);
  await expect.element(screen.getByTestId('open')).toHaveTextContent('true');

  swipe(panel, centre(panel), width * 0.7, 0);
  await expect.element(screen.getByTestId('open')).toHaveTextContent('false');
});

test('a bottom drawer swipes down from its title row, but not from its scrolling body', async () => {
  const { screen, panel } = await openDrawer({ side: 'bottom' });
  const height = panel.getBoundingClientRect().height;
  const body = panel.querySelector('[data-dialog-body]');
  const heading = screen.getByRole('heading', { name: 'Filters' }).element();
  if (body === null) throw new TypeError('no dialog body');

  swipe(body, centre(body), 0, height);
  await expect.element(screen.getByTestId('open')).toHaveTextContent('true');

  swipe(heading, centre(heading), 0, height);
  await expect.element(screen.getByTestId('open')).toHaveTextContent('false');
});

test('direction follows the side and writing direction; a fast flick dismisses from a short distance', () => {
  expect(swipeDirection('end', false)).toEqual({ axis: 'x', sign: 1 });
  expect(swipeDirection('end', true)).toEqual({ axis: 'x', sign: -1 });
  expect(swipeDirection('start', true)).toEqual({ axis: 'x', sign: 1 });
  expect(swipeDirection('top', false)).toEqual({ axis: 'y', sign: -1 });
  expect(swipeDismisses(40, 300, 1)).toBe(true);
  expect(swipeDismisses(40, 300, 0.1)).toBe(false);
  expect(swipeDismisses(160, 300, 0)).toBe(true);
});
