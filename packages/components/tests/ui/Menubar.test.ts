import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import MenubarFixture from './fixtures/MenubarFixture.svelte';
import { instanceOf } from '../dom.ts';
import { settled } from '../timing.ts';

test('a named menubar that is one Tab stop, with ← / → between its menus', async () => {
  const screen = await render(MenubarFixture, {});

  await expect.element(screen.getByRole('menubar', { name: 'Editor' })).toBeInTheDocument();
  const file = screen.getByRole('menuitem', { name: 'File' });
  const view = screen.getByRole('menuitem', { name: 'View' });
  await expect.element(file).toHaveAttribute('aria-haspopup', 'menu');

  await userEvent.tab();
  await expect.element(file).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(view).toHaveFocus();
  await userEvent.tab();
  await expect.element(screen.getByRole('button', { name: 'Open view' })).toHaveFocus();
});

test('Enter opens a menu named by its trigger; → moves straight to the next menu; Escape returns focus', async () => {
  const screen = await render(MenubarFixture, {});
  const file = screen.getByRole('menuitem', { name: 'File' });

  instanceOf(file.element(), HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('menu', { name: 'File' })).toBeInTheDocument();
  await expect.element(screen.getByTestId('state')).toHaveTextContent(/^file /);

  await userEvent.keyboard('{ArrowRight}');
  await expect.element(screen.getByRole('menu', { name: 'View' })).toBeInTheDocument();
  await expect.poll(() => screen.getByRole('menu', { name: 'File' }).elements()).toHaveLength(0);

  await userEvent.keyboard('{Escape}');
  await expect.poll(() => screen.getByRole('menu').elements()).toHaveLength(0);
  await expect.element(screen.getByRole('menuitem', { name: 'View' })).toHaveFocus();
  await expect.element(screen.getByTestId('state')).toHaveTextContent(/^none /);
});

test('after Enter, a pointerenter the pointer did not make leaves the open menu alone', async () => {
  const screen = await render(MenubarFixture, {});
  const view = () => screen.getByRole('menuitem', { name: 'View' }).element();

  instanceOf(screen.getByRole('menuitem', { name: 'File' }).element(), HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('menu', { name: 'File' })).toBeInTheDocument();

  // Chromium sends this late to a trigger that renders under a resting pointer.
  view().dispatchEvent(new PointerEvent('pointerenter'));
  await settled();
  await expect.element(screen.getByRole('menu', { name: 'File' })).toBeInTheDocument();
  await expect.element(screen.getByTestId('state')).toHaveTextContent(/^file /);

  // Once the pointer moves, hovering another trigger switches menus again.
  document.dispatchEvent(new PointerEvent('pointermove'));
  view().dispatchEvent(new PointerEvent('pointerenter'));
  await expect.element(screen.getByRole('menu', { name: 'View' })).toBeInTheDocument();
});

test('the shared item parts work inside it: items, checkbox and radio items', async () => {
  const onNew = vi.fn<() => void>();
  const screen = await render(MenubarFixture, { onNew });

  await userEvent.click(screen.getByRole('menuitem', { name: 'File' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'New plan' }));
  expect(onNew).toHaveBeenCalledOnce();

  await userEvent.click(screen.getByRole('menuitem', { name: 'View' }));
  await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show grid' }));
  await expect.element(screen.getByTestId('state')).toHaveTextContent('grid');

  await userEvent.click(screen.getByRole('menuitem', { name: 'View' }));
  await userEvent.click(screen.getByRole('menuitemradio', { name: '100%' }));
  await expect.element(screen.getByTestId('state')).toHaveTextContent(/ 100$/);
});

test('value opens a menu from code', async () => {
  const screen = await render(MenubarFixture, {});

  await userEvent.click(screen.getByRole('button', { name: 'Open view' }));

  await expect.element(screen.getByRole('menu', { name: 'View' })).toBeInTheDocument();
});

test('a disabled menu cannot be opened', async () => {
  const screen = await render(MenubarFixture, {});

  await expect.element(screen.getByRole('menuitem', { name: 'Help' })).toBeDisabled();
});
