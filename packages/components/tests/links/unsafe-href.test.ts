/**
 * Components that render a caller's URL drop an unsafe scheme the way `Link`
 * does: the element stays, with no `href` (or `action`) to run.
 */
import { createRawSnippet } from 'svelte';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import TaskList from '../../src/lib/data/TaskList.svelte';
import Steps from '../../src/lib/feedback/Steps.svelte';
import Breadcrumbs from '../../src/lib/layout/Breadcrumbs.svelte';
import FilterBar from '../../src/lib/layout/FilterBar.svelte';
import Chip from '../../src/lib/ui/Chip.svelte';
import ConfirmButton from '../../src/lib/ui/ConfirmButton.svelte';
import IconButton from '../../src/lib/ui/IconButton.svelte';

const UNSAFE = ' \tJaVaScRiPt:alert(1)';

const icon = createRawSnippet(() => ({ render: () => '<svg></svg>' }));

test('a Chip with an unsafe href is a plain chip', async () => {
  const screen = await render(Chip, { label: 'EVG', href: UNSAFE, 'data-testid': 'chip' });

  await expect.element(screen.getByTestId('chip')).toBeInTheDocument();
  expect(screen.getByRole('link').elements()).toHaveLength(0);
});

test('an IconButton with an unsafe href is a button', async () => {
  const screen = await render(IconButton, { label: 'Open', icon, href: UNSAFE, tooltip: false });

  await expect.element(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
  expect(screen.getByRole('link').elements()).toHaveLength(0);
});

test('an IconButton drops an unsafe formaction', async () => {
  const screen = await render(IconButton, {
    label: 'Save',
    icon,
    formaction: 'javascript:alert(1)',
    tooltip: false,
  });

  await expect
    .element(screen.getByRole('button', { name: 'Save' }))
    .not.toHaveAttribute('formaction');
});

test('a crumb with an unsafe href is text, and its safe siblings stay links', async () => {
  const screen = await render(Breadcrumbs, {
    items: [{ label: 'Home', href: '/' }, { label: 'Evil', href: UNSAFE }, { label: 'Here' }],
  });

  await expect.element(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
  await expect.element(screen.getByText('Evil')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Evil' }).elements()).toHaveLength(0);
});

test('a step with an unsafe href is not a link', async () => {
  const screen = await render(Steps, {
    label: 'Checkout',
    current: 1,
    items: [
      { id: 'cart', label: 'Cart', href: UNSAFE },
      { id: 'pay', label: 'Pay' },
    ],
  });

  await expect.element(screen.getByRole('list', { name: 'Checkout' })).toBeInTheDocument();
  expect(screen.getByRole('listitem').elements()).toHaveLength(2);
  expect(screen.getByRole('link').elements()).toHaveLength(0);
});

test('a filter option with an unsafe href keeps its text and loses its href', async () => {
  const screen = await render(FilterBar, {
    label: 'Status',
    options: [{ key: 'all', label: 'All', href: UNSAFE, active: true }],
  });

  const option = screen.getByText('All');
  await expect.element(option).toBeInTheDocument();
  await expect.element(option).not.toHaveAttribute('href');
});

test('a task with an unsafe href is text', async () => {
  const screen = await render(TaskList, {
    sections: [
      {
        title: 'Set up',
        tasks: [{ id: 'beds', title: 'Add beds', href: UNSAFE, status: 'not-started' }],
      },
    ],
  });

  await expect.element(screen.getByText('Add beds')).toBeInTheDocument();
  expect(screen.getByRole('link').elements()).toHaveLength(0);
});

test('ConfirmButton drops an unsafe formAction', async () => {
  const screen = await render(ConfirmButton, { formAction: 'javascript:alert(1)' });

  const form = screen.container.querySelector('form');
  expect(form).not.toBeNull();
  expect(form?.hasAttribute('action')).toBe(false);
});
