import { page, userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import { flushSync } from 'svelte';
import { gridTarget } from '../../src/lib/layout/app-tabs.ts';
import type { AppTabCard } from '../../src/lib/layout/app-tabs.ts';
import TabOverviewFixture from './fixtures/TabOverviewFixture.svelte';

const tabs: readonly AppTabCard[] = [
  {
    id: 'a',
    title: 'Ada Lovelace',
    description: 'Mathematician',
    extract: 'Wrote the first program.',
  },
  {
    id: 'b',
    title: 'Charles Babbage',
    image: { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
  },
  { id: 'c', title: 'Analytical Engine' },
];

async function opened(initial: readonly AppTabCard[] = tabs, withNew = true) {
  const screen = await render(TabOverviewFixture, { initial, withNew });
  await userEvent.click(screen.getByRole('button', { name: 'Show tabs' }));
  await expect.element(screen.getByRole('list', { name: 'Open tabs' })).toBeInTheDocument();
  return screen;
}

const card = (title: string) => page.getByRole('button', { name: new RegExp(`^${title}`) });

const item = (title: string): Element | null => card(title).element().closest('li');

/** Swipes a touch pointer sideways by `dx` in ten steps. */
function swipe(target: Element | null, dx: number): void {
  const init = { bubbles: true, pointerId: 5, pointerType: 'touch' };
  target?.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: 200, clientY: 20 }));
  for (let step = 1; step <= 10; step++) {
    target?.dispatchEvent(
      new PointerEvent('pointermove', { ...init, clientX: 200 + (dx * step) / 10, clientY: 20 }),
    );
  }
  target?.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: 200 + dx, clientY: 20 }));
  flushSync();
}

test('closed, it shows only the current page', async () => {
  const screen = await render(TabOverviewFixture, { initial: tabs });

  await expect.element(screen.getByRole('heading', { name: 'Ada Lovelace' })).toBeVisible();
  expect(screen.getByRole('list').elements()).toHaveLength(0);
});

test('open, it lists every tab, marks the current one and focuses it', async () => {
  const screen = await opened();

  expect(screen.getByRole('listitem').elements()).toHaveLength(4);
  await expect.element(card('Ada Lovelace')).toHaveAttribute('aria-current', 'true');
  await expect.element(card('Ada Lovelace')).toHaveFocus();
  // The page stays mounted, hidden, so it leaves the accessibility tree.
  expect(screen.getByRole('heading').elements()).toHaveLength(0);
});

test('the grid is one Tab stop, and the arrows and End move through it', async () => {
  await opened();

  await userEvent.keyboard('{ArrowRight}');
  await expect.element(card('Charles Babbage')).toHaveFocus();
  await expect.element(card('Charles Babbage')).toHaveAttribute('tabindex', '0');
  await expect.element(card('Ada Lovelace')).toHaveAttribute('tabindex', '-1');

  await userEvent.keyboard('{End}');
  await expect.element(page.getByRole('button', { name: 'New tab' })).toHaveFocus();
});

test('picking a tab closes the overview on its page', async () => {
  const screen = await opened();

  await userEvent.click(card('Analytical Engine'));

  await expect.element(screen.getByRole('heading', { name: 'Analytical Engine' })).toBeVisible();
  await expect.poll(() => screen.getByRole('list').elements()).toHaveLength(0);
});

test('Escape and Done go back to the current tab', async () => {
  const screen = await opened();

  await userEvent.keyboard('{ArrowRight}');
  await userEvent.keyboard('{Escape}');
  await expect.element(screen.getByRole('heading', { name: 'Ada Lovelace' })).toBeVisible();

  await userEvent.click(screen.getByRole('button', { name: 'Show tabs' }));
  await userEvent.click(screen.getByRole('button', { name: 'Done' }));
  await expect.element(screen.getByRole('heading', { name: 'Ada Lovelace' })).toBeVisible();
});

test('Delete closes the focused tab and focus moves to the next card', async () => {
  const screen = await opened();

  await userEvent.keyboard('{Delete}');

  await expect.element(card('Charles Babbage')).toHaveFocus();
  await expect
    .poll(() => screen.getByRole('button', { name: /^Ada Lovelace/ }).elements())
    .toHaveLength(0);
});

test("each card's close button is named for its tab and out of the Tab order", async () => {
  const screen = await opened();
  const close = screen.getByRole('button', { name: 'Close Charles Babbage' });

  await expect.element(close).toHaveAttribute('tabindex', '-1');
  await userEvent.click(close);
  expect(screen.getByRole('listitem').elements()).toHaveLength(3);
});

test('a card swiped past a third of its width closes; a short swipe does not', async () => {
  const screen = await opened();
  swipe(item('Charles Babbage'), 12);
  expect(screen.getByRole('listitem').elements()).toHaveLength(4);

  swipe(item('Charles Babbage'), -1000);
  await expect.poll(() => screen.getByRole('listitem').elements()).toHaveLength(3);
});

test('New tab opens a tab and shows its page', async () => {
  const screen = await opened();

  await userEvent.click(screen.getByRole('button', { name: 'New tab' }));

  await expect.element(screen.getByRole('heading', { name: 'New page 1' })).toBeVisible();
});

test('without onnew there is no New tab card', async () => {
  const screen = await opened(tabs, false);

  expect(screen.getByRole('button', { name: 'New tab' }).elements()).toHaveLength(0);
});

test('Close all asks first', async () => {
  const screen = await opened();

  await userEvent.click(screen.getByRole('button', { name: 'Close all' }));
  await expect.element(screen.getByText('Close every tab?')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Close all tabs' }));

  await expect
    .poll(() => screen.getByRole('button', { name: /^Ada Lovelace/ }).elements())
    .toHaveLength(0);
});

test('gridTarget moves by rows, stops at the edges, and mirrors in RTL', () => {
  expect(gridTarget('ArrowDown', 1, 7, 3, 'ltr')).toBe(4);
  expect(gridTarget('ArrowDown', 5, 7, 3, 'ltr')).toBe(5);
  expect(gridTarget('ArrowUp', 1, 7, 3, 'ltr')).toBe(1);
  expect(gridTarget('ArrowUp', 4, 7, 3, 'ltr')).toBe(1);
  expect(gridTarget('ArrowRight', 6, 7, 3, 'ltr')).toBe(6);
  expect(gridTarget('ArrowLeft', 0, 7, 3, 'ltr')).toBe(0);
  expect(gridTarget('ArrowLeft', 2, 7, 3, 'rtl')).toBe(3);
  expect(gridTarget('Tab', 2, 7, 3, 'ltr')).toBeUndefined();
});
