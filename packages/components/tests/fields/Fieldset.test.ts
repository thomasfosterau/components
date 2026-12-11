import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import FieldsetFixture from './fixtures/FieldsetFixture.svelte';
import FieldsetRoleFixture from './fixtures/FieldsetRoleFixture.svelte';
import FieldsetSectionFixture from './fixtures/FieldsetSectionFixture.svelte';
import { instanceOf } from '../dom.ts';

test('the legend names the group', async () => {
  const screen = await render(FieldsetFixture, { legend: 'Growing conditions' });

  await expect
    .element(screen.getByRole('group', { name: /Growing conditions/ }))
    .toBeInTheDocument();
});

test('the hint and the errors are described from the fieldset, not from each box', async () => {
  const screen = await render(FieldsetFixture, {
    legend: 'Growing conditions',
    hint: 'Tick everything this plant tolerates.',
    errors: ['Choose at least one condition.'],
  });

  const group = screen.getByRole('group', { name: /Growing conditions/ }).element();
  const describedBy = group.getAttribute('aria-describedby') ?? '';
  const [hintId, errorId] = describedBy.split(' ');

  expect(describedBy.split(' ')).toHaveLength(2);
  expect(document.getElementById(hintId ?? '')?.textContent).toBe(
    'Tick everything this plant tolerates.',
  );
  expect(document.getElementById(errorId ?? '')?.getAttribute('role')).toBe('alert');
});

test('required reads out after the legend and marks the group', async () => {
  const screen = await render(FieldsetFixture, { legend: 'Growing conditions', required: true });

  const group = screen.getByRole('group', { name: 'Growing conditions (required)' });
  await expect.element(group).toBeInTheDocument();
});

test('a group with nothing to say carries no aria-describedby', async () => {
  const screen = await render(FieldsetFixture, { legend: 'Growing conditions' });

  await expect
    .element(screen.getByRole('group', { name: /Growing conditions/ }))
    .not.toHaveAttribute('aria-describedby');
});

test('the legend carries the id it hands its children as `labelId`', async () => {
  const screen = await render(FieldsetRoleFixture, {});

  const legend = screen.container.querySelector('legend');
  expect(legend?.id).not.toBe('');
  await expect
    .element(screen.getByRole('radiogroup', { name: 'Watering' }))
    .toHaveAttribute('aria-labelledby', legend?.id ?? '');
});

test('disabled reaches every field inside, nested fieldsets included, and leaves them out of a post', async () => {
  const screen = await render(FieldsetSectionFixture, { disabled: true });

  const company = screen.getByRole('textbox', { name: 'Company' });
  await expect.element(company).toBeDisabled();
  await expect.element(screen.getByRole('checkbox', { name: 'Express' })).toBeDisabled();
  const form = instanceOf(company.element(), HTMLInputElement).form;
  expect([...new FormData(form ?? undefined).keys()]).toEqual([]);
});

test('each field in a section keeps its own label', async () => {
  const screen = await render(FieldsetSectionFixture, {});

  await expect.element(screen.getByRole('textbox', { name: 'Company' })).toBeEnabled();
  await expect.element(screen.getByRole('group', { name: 'Delivery' })).toBeInTheDocument();
});
