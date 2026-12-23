import { page, userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import type { AppTabCard } from '../../src/lib/layout/app-tabs.ts';
import TabSwitcherBarFixture from './fixtures/TabSwitcherBarFixture.svelte';

const tabs: readonly AppTabCard[] = [
  { id: 'a', title: 'Ada Lovelace' },
  { id: 'b', title: 'Charles Babbage' },
  { id: 'c', title: 'Analytical Engine' },
];

const heading = (name: string) => page.getByRole('heading', { name });
const count = () => page.getByRole('button', { name: /^Show all tabs/ });
const logged = () => page.getByTestId('log').getByRole('listitem');

test('names the bar and counts the tabs', async () => {
  const screen = await render(TabSwitcherBarFixture, { initial: tabs });

  await expect.element(screen.getByRole('navigation', { name: 'Tabs' })).toBeInTheDocument();
  await expect.element(count()).toHaveAccessibleName('Show all tabs (3)');
  await expect.element(count()).toHaveTextContent('3');
});

test('previous and next move between neighbours, and stop at the ends', async () => {
  const screen = await render(TabSwitcherBarFixture, { initial: tabs });
  const previous = screen.getByRole('button', { name: 'Previous tab' });
  const next = screen.getByRole('button', { name: 'Next tab' });

  await expect.element(previous).toBeDisabled();
  await userEvent.click(next);
  await expect.element(heading('Charles Babbage')).toBeInTheDocument();
  await userEvent.click(next);
  await expect.element(heading('Analytical Engine')).toBeInTheDocument();
  await expect.element(next).toBeDisabled();
  await userEvent.click(previous);
  await expect.element(heading('Charles Babbage')).toBeInTheDocument();
});

test('a tap, Enter or Space on the count opens the overview, not the menu', async () => {
  await render(TabSwitcherBarFixture, { initial: tabs });

  await userEvent.click(count());
  await expect.element(logged()).toHaveTextContent('overview');
  const button = count().element();
  if (button instanceof HTMLElement) button.focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard(' ');
  expect(logged().elements()).toHaveLength(3);
  await expect.poll(() => page.getByRole('menu').elements()).toHaveLength(0);
});

test('a right click opens the menu; Close tab closes the current tab', async () => {
  await render(TabSwitcherBarFixture, { initial: tabs, start: 'b' });

  await userEvent.click(count(), { button: 'right' });
  await expect.element(page.getByRole('menu', { name: 'Tab actions' })).toBeVisible();
  await userEvent.click(page.getByRole('menuitem', { name: 'Close tab' }));

  await expect.element(heading('Analytical Engine')).toBeInTheDocument();
  await expect.element(count()).toHaveAccessibleName('Show all tabs (2)');
  await expect.poll(() => logged().elements()).toHaveLength(0);
});

test('a long press opens the menu without opening the overview', async () => {
  await render(TabSwitcherBarFixture, { initial: tabs });
  const button = count().element();
  const init = { bubbles: true, pointerId: 1, pointerType: 'touch', button: 0 };

  button.dispatchEvent(new PointerEvent('pointerdown', init));
  await new Promise((resolve) => setTimeout(resolve, 600));
  button.dispatchEvent(new PointerEvent('pointerup', init));
  button.dispatchEvent(new MouseEvent('click', { bubbles: true }));

  await expect.element(page.getByRole('menuitem', { name: 'New tab' })).toBeVisible();
  expect(logged().elements()).toHaveLength(0);
});

test('without handlers the menu offers neither action', async () => {
  await render(TabSwitcherBarFixture, { initial: tabs, withActions: false });

  await userEvent.click(count(), { button: 'right' });
  await expect.poll(() => page.getByRole('menuitem').elements()).toHaveLength(0);
});

test('registers its shortcuts with the hotkey registry', async () => {
  await render(TabSwitcherBarFixture, { initial: tabs });

  await userEvent.keyboard('gt');
  await expect.element(heading('Charles Babbage')).toBeInTheDocument();
  await userEvent.keyboard('g{Shift>}T{/Shift}');
  await expect.element(heading('Ada Lovelace')).toBeInTheDocument();
  await userEvent.keyboard('tn');
  await expect.element(heading('New page 1')).toBeInTheDocument();
  await userEvent.keyboard('tx');
  await expect.element(heading('Analytical Engine')).toBeInTheDocument();
  await userEvent.keyboard('to');
  await expect.element(logged()).toHaveTextContent('overview');
});

test('shortcuts can be rebound or turned off', async () => {
  await render(TabSwitcherBarFixture, {
    initial: tabs,
    shortcuts: { next: ['n'], overview: false },
  });

  await userEvent.keyboard('to');
  await userEvent.keyboard('n');
  await expect.element(heading('Charles Babbage')).toBeInTheDocument();
  await expect.poll(() => logged().elements()).toHaveLength(0);
});
