import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import PopoverFixture from './fixtures/PopoverFixture.svelte';
import { instanceOf } from '../dom.ts';
import { settled } from '../timing.ts';

test('the trigger announces the panel it opens', async () => {
  const screen = await render(PopoverFixture, {
    title: 'Filter observations',
    triggerLabel: 'Filters',
  });

  const trigger = screen.getByRole('button', { name: 'Filters' });
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect.element(trigger).toHaveAttribute('aria-haspopup', 'dialog');

  await userEvent.click(trigger);

  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
});

test('the title becomes the panel’s accessible name', async () => {
  const screen = await render(PopoverFixture, {
    title: 'Filter observations',
    triggerLabel: 'Filters',
  });

  await userEvent.click(screen.getByRole('button', { name: 'Filters' }));

  await expect
    .element(screen.getByRole('dialog', { name: 'Filter observations' }))
    .toBeInTheDocument();
});

test('the close button is labelled and closes the panel', async () => {
  const screen = await render(PopoverFixture, {
    title: 'Filter observations',
    triggerLabel: 'Filters',
    closeLabel: 'Close this panel',
  });

  await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
  await userEvent.click(screen.getByRole('button', { name: 'Close this panel' }));

  await expect.poll(() => screen.getByRole('dialog').elements()).toHaveLength(0);
});

test('Escape closes it and returns focus to the trigger', async () => {
  const screen = await render(PopoverFixture, {
    title: 'Filter observations',
    triggerLabel: 'Filters',
  });

  const trigger = screen.getByRole('button', { name: 'Filters' });
  await userEvent.click(trigger);
  await expect.element(screen.getByRole('dialog')).toBeInTheDocument();

  await userEvent.keyboard('{Escape}');

  await expect.poll(() => screen.getByRole('dialog').elements()).toHaveLength(0);
  await expect.element(trigger).toHaveFocus();
});

test('modal decides whether focus can leave the panel', async () => {
  for (const [modal, staysInside] of [
    [false, false],
    ['trap-focus', true],
  ] as const) {
    const screen = await render(PopoverFixture, {
      title: 'Filters',
      triggerLabel: 'Filters',
      modal,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
    const panel = screen.getByRole('dialog');
    await expect.poll(() => panel.element().contains(document.activeElement)).toBe(true);

    const outside = instanceOf(
      screen.getByRole('button', { name: 'Outside' }).element(),
      HTMLElement,
    );
    outside.focus();
    await settled();
    expect(document.activeElement === outside).toBe(!staysInside);
    await screen.unmount();
  }
});

test('modal true also stops the page scrolling', async () => {
  const screen = await render(PopoverFixture, {
    title: 'Filters',
    triggerLabel: 'Filters',
    modal: true,
  });
  await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
  await expect.element(screen.getByRole('dialog')).toBeInTheDocument();

  await expect.poll(() => getComputedStyle(document.documentElement).overflow).toBe('hidden');
});

test('openOnHover opens on hover without taking focus', async () => {
  const screen = await render(PopoverFixture, {
    title: 'Filters',
    triggerLabel: 'Filters',
    openOnHover: true,
    openDelay: 0,
  });

  await userEvent.hover(screen.getByRole('button', { name: 'Filters' }));

  const dialog = screen.getByRole('dialog', { name: 'Filters' });
  await expect.element(dialog).toBeInTheDocument();
  await settled();
  expect(dialog.element().contains(document.activeElement)).toBe(false);
});
