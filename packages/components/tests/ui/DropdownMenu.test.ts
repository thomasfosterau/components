import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import MenuDropdownFixture from './fixtures/MenuDropdownFixture.svelte';
import MenuFilterFixture from './fixtures/MenuFilterFixture.svelte';
import { flushSync } from 'svelte';

test('announces the popup on the trigger', async () => {
  const screen = await render(MenuDropdownFixture, {});

  const trigger = screen.getByRole('button', { name: 'Ada Lovelace' });
  await expect.element(trigger).toHaveAttribute('aria-haspopup', 'menu');
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');

  await userEvent.click(trigger);

  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect.element(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();
});

test('moves between items with the arrow keys and closes on Escape', async () => {
  const screen = await render(MenuDropdownFixture, {});

  const trigger = screen.getByRole('button', { name: 'Ada Lovelace' });
  await userEvent.click(trigger);

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('menuitem', { name: 'Your profile' })).toHaveFocus();

  // `Settings` is disabled, so the arrow key skips it entirely.
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('menuitem', { name: 'Sign out' })).toHaveFocus();

  await userEvent.keyboard('{Escape}');
  await expect.poll(() => screen.getByRole('menu').elements()).toHaveLength(0);
  await expect.element(trigger).toHaveFocus();
});

test('the presentational list does not come between the menu and its items', async () => {
  const screen = await render(MenuDropdownFixture, {});

  await userEvent.click(screen.getByRole('button', { name: 'Ada Lovelace' }));

  // `role="none"` on the `<ul>`/`<li>` styling wrappers, so `role="menu"`
  // still owns its `role="menuitem"` children in the accessibility tree.
  const menu = screen.getByRole('menu').element();
  expect(menu.querySelector('ul')?.getAttribute('role')).toBe('none');
  expect(menu.querySelectorAll('li[role="none"]').length).toBeGreaterThan(0);
});

test('filterable: typing hides the items that do not match, and ↓ moves into the rest', async () => {
  const screen = await render(MenuFilterFixture, { filterable: true });

  await userEvent.click(screen.getByRole('button', { name: 'Move' }));
  const box = screen.getByRole('searchbox', { name: 'Filter' });
  await expect.element(box).toHaveFocus();

  // "b" would be typeahead for "North bed"'s neighbours; here it stays in the box.
  await userEvent.keyboard('bed');
  await expect.element(box).toHaveValue('bed');
  await expect.element(box).toHaveFocus();
  await expect.element(screen.getByRole('menuitem', { name: 'North bed' })).toBeVisible();
  await expect
    .poll(() => screen.getByRole('menuitem', { name: 'Herb pot' }).elements())
    .toHaveLength(0);
  // A group with no matches goes with its heading.
  await expect.poll(() => screen.getByRole('group', { name: 'Pots' }).elements()).toHaveLength(0);
  await expect.poll(() => screen.getByRole('separator').elements()).toHaveLength(0);

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('menuitem', { name: 'North bed' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('menuitem', { name: 'South bed' })).toHaveFocus();
  // Hidden items leave the arrow-key order.
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('menuitem', { name: 'North bed' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
});

test('filterable: says so when nothing matches, and clears the query on close', async () => {
  const screen = await render(MenuFilterFixture, { filterable: true });

  const trigger = screen.getByRole('button', { name: 'Move' });
  await userEvent.click(trigger);
  await expect.element(screen.getByRole('searchbox', { name: 'Filter' })).toHaveFocus();
  await userEvent.keyboard('shed');
  await expect
    .element(screen.getByRole('menu').getByRole('status'))
    .toHaveTextContent('No matches');

  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
  await userEvent.click(trigger);
  await expect.element(screen.getByRole('searchbox', { name: 'Filter' })).toHaveValue('');
  await expect.element(screen.getByRole('menuitem', { name: 'Herb pot' })).toBeVisible();
});

test('openOnHover: a resting mouse opens it without taking focus, and leaving closes it', async () => {
  const screen = await render(MenuFilterFixture, { openOnHover: true });

  const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
  const element = elsewhere.element();
  if (element instanceof HTMLElement) element.focus();
  await userEvent.hover(screen.getByRole('button', { name: 'Move' }));
  await expect.element(screen.getByTestId('open')).toHaveTextContent('open');
  await expect.element(screen.getByRole('menu', { name: 'Move to' })).toBeVisible();
  await expect.element(elsewhere).toHaveFocus();

  await userEvent.hover(elsewhere);
  await expect.element(screen.getByTestId('open')).toHaveTextContent('closed');
});

test('openOnHover: clicking the trigger of a hover-opened menu pins it open', async () => {
  const screen = await render(MenuFilterFixture, { openOnHover: true });

  const trigger = screen.getByRole('button', { name: 'Move' });
  await userEvent.hover(trigger);
  await expect.element(screen.getByTestId('open')).toHaveTextContent('open');
  await userEvent.click(trigger);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await userEvent.hover(screen.getByRole('button', { name: 'Elsewhere' }));
    // Every pending timer, the close delay among them, runs.
    vi.runAllTimers();
    flushSync();
    expect(screen.getByTestId('open').element().textContent).toBe('open');
  } finally {
    vi.useRealTimers();
  }
});
