import { page, userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import ScrollRegionFixture from './fixtures/ScrollRegionFixture.svelte';

const region = () => page.getByTestId('region');

test('content that fits leaves a plain box: no Tab stop, no landmark, no overflow marks', async () => {
  await render(ScrollRegionFixture, { rows: 3 });

  const box = region();
  await expect.element(box).not.toHaveAttribute('tabindex');
  await expect.element(box).not.toHaveAttribute('role');
  await expect.element(box).not.toHaveAttribute('data-has-overflow-y');
});

test('overflowing content makes it a named region and a Tab stop', async () => {
  await render(ScrollRegionFixture, { rows: 20 });

  await expect
    .element(page.getByRole('region', { name: 'Release notes' }))
    .toHaveAttribute('tabindex', '0');
  await userEvent.click(page.getByRole('button', { name: 'More' }));
  await userEvent.tab();
  await expect.element(region()).toHaveFocus();
});

test('the edges it hides content past are marked, with how far, as it scrolls', async () => {
  await render(ScrollRegionFixture, { rows: 20 });
  const box = region();
  // 20 rows of 20px in a 100px box: 300px hidden below.
  await expect.element(box).toHaveAttribute('data-has-overflow-y');
  await expect.element(box).toHaveAttribute('data-overflow-y-end');
  await expect.element(box).not.toHaveAttribute('data-overflow-y-start');
  expect(box.element().style.getPropertyValue('--scroll-area-overflow-y-end')).toBe('300px');

  box.element().scrollTop = 100;
  await expect.element(box).toHaveAttribute('data-overflow-y-start');
  await expect
    .poll(() => box.element().style.getPropertyValue('--scroll-area-overflow-y-start'))
    .toBe('100px');
  expect(box.element().style.getPropertyValue('--scroll-area-overflow-y-end')).toBe('200px');
});

test('content that shrinks to fit takes the Tab stop and the landmark away again', async () => {
  await render(ScrollRegionFixture, { rows: 20 });
  await expect.element(page.getByRole('region', { name: 'Release notes' })).toBeInTheDocument();

  await userEvent.click(page.getByRole('button', { name: 'Fewer' }));
  await expect.element(region()).not.toHaveAttribute('tabindex');
  await expect.element(region()).not.toHaveAttribute('data-has-overflow-y');
});

test('x edges are inline start and end, so they follow dir="rtl"', async () => {
  await render(ScrollRegionFixture, { rows: 2, wide: true, dir: 'rtl' });
  const box = region();

  // Scrolled to its start, which under RTL is the right edge: the content runs on past the left.
  await expect.element(box).toHaveAttribute('data-overflow-x-end');
  await expect.element(box).not.toHaveAttribute('data-overflow-x-start');
});
