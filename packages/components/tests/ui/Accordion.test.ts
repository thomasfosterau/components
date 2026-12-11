/**
 * `Accordion` — APG accordion: real headings, `aria-expanded`
 * buttons controlling labelled regions, single / multiple / required, and
 * find-in-page-reachable closed panels.
 */

import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import AccordionFixture from './fixtures/AccordionFixture.svelte';
import { instanceOf } from '../dom.ts';

test('every title is a native heading at headingLevel', async () => {
  const screen = await render(AccordionFixture, {});

  const headings = screen.getByRole('heading', { level: 3 });
  expect(headings.elements().map((heading) => heading.tagName)).toEqual(['H3', 'H3', 'H3']);
  expect(headings.elements().map((heading) => heading.textContent?.trim())).toEqual([
    'Spring',
    'Summer',
    'Autumn',
  ]);
  expect(headings.first().element().hasAttribute('role')).toBe(false);
});

test('headingLevel={2} changes every heading', async () => {
  const screen = await render(AccordionFixture, { headingLevel: 2 });

  expect(screen.getByRole('heading', { level: 2 }).elements()).toHaveLength(3);
});

test('a button expands its panel, a region named by the button', async () => {
  const screen = await render(AccordionFixture, {});

  const spring = screen.getByRole('button', { name: 'Spring', exact: true });
  await expect.element(spring).toHaveAttribute('aria-expanded', 'false');
  await spring.click();
  await expect.element(spring).toHaveAttribute('aria-expanded', 'true');
  const region = screen.getByRole('region', { name: 'Spring' });
  await expect.element(region).toBeVisible();
  await expect.element(region).toHaveTextContent('Sow broad beans.');
  expect(spring.element().getAttribute('aria-controls')).toBe(region.element().id);
});

test('type="single": opening one closes the other, and value binds', async () => {
  const screen = await render(AccordionFixture, {});

  await screen.getByRole('button', { name: 'Spring', exact: true }).click();
  await screen.getByRole('button', { name: 'Summer', exact: true }).click();
  await expect
    .element(screen.getByRole('button', { name: 'Spring', exact: true }))
    .toHaveAttribute('aria-expanded', 'false');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('summer');
});

test('required: the open item will not close, and says so', async () => {
  const screen = await render(AccordionFixture, { required: true, initial: 'spring' });

  const spring = screen.getByRole('button', { name: 'Spring', exact: true });
  await expect.element(spring).toHaveAttribute('aria-expanded', 'true');
  await expect.element(spring).toHaveAttribute('aria-disabled', 'true');
  // Playwright refuses to click an aria-disabled element; a reader's
  // activation still reaches it, so dispatch the click directly.
  instanceOf(spring.element(), HTMLButtonElement).click();
  await expect.element(spring).toHaveAttribute('aria-expanded', 'true');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('spring');
});

test('type="multiple": two open at once', async () => {
  const screen = await render(AccordionFixture, { type: 'multiple' });

  await screen.getByRole('button', { name: 'Spring', exact: true }).click();
  await screen.getByRole('button', { name: 'Summer', exact: true }).click();
  await expect.element(screen.getByRole('region', { name: 'Spring' })).toBeVisible();
  await expect.element(screen.getByRole('region', { name: 'Summer' })).toBeVisible();
  await expect.element(screen.getByTestId('value')).toHaveTextContent('spring,summer');
});

test('↓ moves focus to the next header; a disabled item is skipped and inert', async () => {
  const screen = await render(AccordionFixture, {});

  const spring = screen.getByRole('button', { name: 'Spring', exact: true });
  instanceOf(spring.element(), HTMLButtonElement).focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('button', { name: 'Summer', exact: true })).toHaveFocus();
  await expect.element(screen.getByRole('button', { name: 'Autumn', exact: true })).toBeDisabled();
});

test('searchable: a closed panel is hidden="until-found"; off, it is plain hidden', async () => {
  const screen = await render(AccordionFixture, {});
  const content = screen.container.querySelector('[aria-labelledby]');
  expect(content?.getAttribute('hidden')).toBe('until-found');

  await screen.unmount();
  const plain = await render(AccordionFixture, { searchable: false });
  const closed = plain.container.querySelector('[data-accordion-content]');
  expect(closed?.getAttribute('hidden')).not.toBe('until-found');
});

test('a closed panel stays mounted, hidden, so its contents keep their state', async () => {
  const screen = await render(AccordionFixture, { searchable: false });

  const button = screen.getByRole('button', { name: 'Spring', exact: true });
  await userEvent.click(button);
  await userEvent.click(button);
  const panel = screen.getByText('Sow broad beans.');
  await expect.element(panel).toBeInTheDocument();
  await expect.element(panel).not.toBeVisible();
});

test('horizontal: ← / → move between headers, ↓ does not', async () => {
  const screen = await render(AccordionFixture, { orientation: 'horizontal' });

  const spring = screen.getByRole('button', { name: 'Spring', exact: true });
  instanceOf(spring.element(), HTMLButtonElement).focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(spring).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(screen.getByRole('button', { name: 'Summer', exact: true })).toHaveFocus();
});

test('each panel publishes its measured size for animation', async () => {
  const screen = await render(AccordionFixture, { initial: 'spring' });

  const panel = instanceOf(screen.getByRole('region', { name: 'Spring' }).element(), HTMLElement);
  expect(panel.style.getPropertyValue('--accordion-panel-height')).toBe(`${panel.scrollHeight}px`);
  expect(panel.style.getPropertyValue('--accordion-panel-width')).toMatch(/^\d+px$/);
});

test('find-in-page opens a closed panel: beforematch opens its item', async () => {
  const screen = await render(AccordionFixture, {});

  const panel = screen.container.querySelector('[data-accordion-content]');
  panel?.dispatchEvent(new Event('beforematch'));
  await expect
    .element(screen.getByRole('button', { name: 'Spring', exact: true }))
    .toHaveAttribute('aria-expanded', 'true');
  await expect.element(screen.getByTestId('value')).toHaveTextContent('spring');
});

test('End and Home go to the last and first enabled header; ↓ wraps', async () => {
  const screen = await render(AccordionFixture, {});

  const spring = screen.getByRole('button', { name: 'Spring', exact: true });
  const summer = screen.getByRole('button', { name: 'Summer', exact: true });
  instanceOf(spring.element(), HTMLButtonElement).focus();
  await userEvent.keyboard('{End}');
  await expect.element(summer).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(spring).toHaveFocus();
  await userEvent.keyboard('{End}{Home}');
  await expect.element(spring).toHaveFocus();
});

test('horizontal in RTL: ← moves to the next header', async () => {
  const screen = await render(AccordionFixture, { orientation: 'horizontal', dir: 'rtl' });

  const spring = screen.getByRole('button', { name: 'Spring', exact: true });
  instanceOf(spring.element(), HTMLButtonElement).focus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(screen.getByRole('button', { name: 'Summer', exact: true })).toHaveFocus();
});

test('a closing panel stays shown, marked data-ending-style, until its transition ends', async () => {
  const screen = await render(AccordionFixture, { initial: 'spring', transition: true });

  const spring = screen.getByRole('button', { name: 'Spring', exact: true });
  const panel = instanceOf(screen.getByRole('region', { name: 'Spring' }).element(), HTMLElement);
  await spring.click();
  await expect.element(spring).toHaveAttribute('aria-expanded', 'false');
  expect(panel.hasAttribute('data-ending-style')).toBe(true);
  expect(panel.hidden).toBe(false);
  await expect.poll(() => panel.hasAttribute('hidden'), { timeout: 2000 }).toBe(true);
  expect(panel.hasAttribute('data-ending-style')).toBe(false);
});
