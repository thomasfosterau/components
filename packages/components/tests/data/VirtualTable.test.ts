/**
 * `VirtualTable` against a real 400 px scroller: a real table whose body
 * holds only a window of rows, each stating its place in the whole, with the
 * focused row kept mounted.
 */

import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import VirtualTableFixture from './fixtures/VirtualTableFixture.svelte';
import { instanceOf } from '../dom.ts';

const frame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

async function scrollTo(scroller: HTMLElement, top: number): Promise<void> {
  scroller.scrollTop = top;
  scroller.dispatchEvent(new Event('scroll'));
  await frame();
  await frame();
}

const bodyRows = (container: HTMLElement): HTMLElement[] => [
  ...container.querySelectorAll<HTMLElement>('tbody > tr[data-index]'),
];

test('a named table of 10,000 rows mounts a window, each row stating its place counting the header', async () => {
  const screen = await render(VirtualTableFixture);
  const table = screen.getByRole('table', { name: 'Observations' });

  await expect.element(table).toHaveAttribute('aria-rowcount', '10001');
  await expect.element(screen.getByRole('columnheader', { name: 'Taxon' })).toBeInTheDocument();
  await expect.element(screen.getByRole('row').first()).toHaveAttribute('aria-rowindex', '1');
  const rows = bodyRows(screen.container);
  expect(rows.length).toBeGreaterThan(5);
  expect(rows.length).toBeLessThan(40);
  expect(rows[0]).toHaveAttribute('aria-rowindex', '2');
  await expect
    .element(screen.getByRole('cell', { name: 'Taxon 1', exact: true }))
    .toBeInTheDocument();

  for (const spacer of screen.container.querySelectorAll('tbody > tr:not([data-index])')) {
    expect(spacer).toHaveAttribute('aria-hidden', 'true');
  }
});

test('scrolling to the middle mounts the rows there, and the scroll height is the whole table', async () => {
  const screen = await render(VirtualTableFixture);
  const scroller = instanceOf(screen.getByTestId('scroller').element(), HTMLElement);
  await expect.element(screen.getByRole('table')).toBeInTheDocument();

  const head = scroller.querySelector('thead')?.getBoundingClientRect().height ?? 0;
  expect(scroller.scrollHeight).toBeCloseTo(10_000 * 40 + head, 0);

  await scrollTo(scroller, 5000 * 40);
  await expect
    .element(screen.getByRole('cell', { name: 'Taxon 5001', exact: true }))
    .toBeInTheDocument();
  const indices = bodyRows(screen.container).map((element) =>
    Number(element.getAttribute('aria-rowindex')),
  );
  expect(Math.min(...indices)).toBeGreaterThan(4980);
  expect(Math.max(...indices)).toBeLessThan(5030);
});

test('total sets aria-rowcount for a collection larger than what is loaded', async () => {
  const screen = await render(VirtualTableFixture, { count: 200, total: 5000 });
  await expect.element(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '5001');
});

test('the row holding focus stays mounted when scrolled far away', async () => {
  const screen = await render(VirtualTableFixture);
  const scroller = instanceOf(screen.getByTestId('scroller').element(), HTMLElement);

  // WebKit reveals a focused element a moment later, which would undo the scroll below.
  instanceOf(
    screen.getByRole('link', { name: 'Taxon 3', exact: true }).element(),
    HTMLElement,
  ).focus({ preventScroll: true });
  await expect.element(screen.getByRole('link', { name: 'Taxon 3', exact: true })).toHaveFocus();

  await scrollTo(scroller, 8000 * 40);
  await expect
    .element(screen.getByRole('cell', { name: 'Taxon 8001', exact: true }))
    .toBeInTheDocument();
  await expect.element(screen.getByRole('link', { name: 'Taxon 3', exact: true })).toHaveFocus();

  await userEvent.keyboard('{Tab}');
  await scrollTo(scroller, 8100 * 40);
  await expect
    .poll(() => screen.getByRole('link', { name: 'Taxon 3', exact: true }).elements().length)
    .toBe(0);
});

test('measured rows tile, and the end of the table is reachable', async () => {
  const screen = await render(VirtualTableFixture, { count: 500, measure: true });
  const scroller = instanceOf(screen.getByTestId('scroller').element(), HTMLElement);
  await expect.element(screen.getByRole('table')).toBeInTheDocument();

  for (let step = 0; step < 6; step += 1) await scrollTo(scroller, scroller.scrollHeight);
  await expect
    .element(screen.getByRole('cell', { name: 'Taxon 500', exact: true }))
    .toBeInTheDocument();
  const rows = bodyRows(screen.container).map((element) => element.getBoundingClientRect());
  const gaps = rows
    .slice(1)
    .map((rect, index) => Math.round(rect.top - (rows[index]?.bottom ?? 0)));
  expect(gaps.every((gap) => gap === 0)).toBe(true);
});
