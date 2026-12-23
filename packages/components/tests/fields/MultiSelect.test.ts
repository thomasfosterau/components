import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import MultiSelectFixture from './fixtures/MultiSelectFixture.svelte';
import { instanceOf } from '../dom.ts';
import { settled } from '../timing.ts';

test('is a combobox named by its label, showing the placeholder', async () => {
  const screen = await render(MultiSelectFixture, {});

  const trigger = screen.getByRole('combobox', { name: 'Growing conditions' });
  await expect.element(trigger).toHaveTextContent('Select…');
  await expect.element(trigger).toHaveAccessibleDescription('Pick all that apply.');
});

test('the listbox is multiselectable and stays open while options are toggled', async () => {
  const screen = await render(MultiSelectFixture, {});

  await userEvent.click(screen.getByRole('combobox', { name: 'Growing conditions' }));
  const listbox = screen.getByRole('listbox');
  await expect.element(listbox).toBeVisible();
  await expect.element(listbox).toHaveAttribute('aria-multiselectable', 'true');

  await userEvent.click(screen.getByRole('option', { name: 'Well-drained' }));
  await userEvent.click(screen.getByRole('option', { name: 'Full sun' }));

  await expect
    .element(screen.getByRole('option', { name: 'Full sun' }))
    .toHaveAttribute('aria-selected', 'true');
  await expect
    .element(screen.getByRole('option', { name: 'Well-drained' }))
    .toHaveAttribute('aria-selected', 'true');
  await expect.element(listbox).toBeVisible();
  // Option order, not click order.
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Full sun|Well-drained');
});

test('the trigger summarises, then overflows past maxShown', async () => {
  const screen = await render(MultiSelectFixture, { values: ['Full sun', 'Well-drained'] });

  const trigger = screen.getByRole('combobox', { name: 'Growing conditions' });
  await expect.element(trigger).toHaveTextContent('Full sun, Well-drained');

  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole('option', { name: 'Moist' }));
  await expect.element(trigger).toHaveTextContent('Full sun, Well-drained, +1');
});

test('Escape closes the listbox and focus returns to the trigger', async () => {
  const screen = await render(MultiSelectFixture, {});

  const trigger = screen.getByRole('combobox', { name: 'Growing conditions' });
  await userEvent.click(trigger);
  await expect.element(screen.getByRole('listbox')).toBeVisible();
  await userEvent.keyboard('{Escape}');

  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();
  await expect.element(trigger).toHaveFocus();
});

test('a wrapping form posts one entry per selected value', async () => {
  const onSubmitted = vi.fn<(data: FormData) => void>();
  const screen = await render(MultiSelectFixture, { values: ['Moist', 'Full sun'], onSubmitted });

  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const data = onSubmitted.mock.calls[0]?.[0];
  expect(data?.getAll('conditions')).toEqual(['Full sun', 'Moist']);
});

test('a disabled option cannot be selected', async () => {
  const screen = await render(MultiSelectFixture, {});

  await userEvent.click(screen.getByRole('combobox', { name: 'Growing conditions' }));
  const bog = screen.getByRole('option', { name: 'Bog' });
  await expect.element(bog).toHaveAttribute('aria-disabled', 'true');
  instanceOf(bog.element(), HTMLElement).click();
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('');
});

test('errors mark the trigger invalid', async () => {
  const screen = await render(MultiSelectFixture, { errors: ['Pick at least one.'] });

  await expect
    .element(screen.getByRole('combobox', { name: 'Growing conditions' }))
    .toHaveAttribute('aria-invalid', 'true');
});

test('grouped options sit in groups named by their headings', async () => {
  const screen = await render(MultiSelectFixture, {
    options: [
      { value: 'sun', label: 'Full sun', group: 'Light' },
      { value: 'shade', label: 'Part shade', group: 'Light' },
      { value: 'drained', label: 'Well-drained', group: 'Soil' },
    ],
  });

  await userEvent.click(screen.getByRole('combobox', { name: 'Growing conditions' }));
  const soil = screen.getByRole('group', { name: 'Soil' });
  await expect.element(soil).toBeVisible();
  await expect.element(soil.getByRole('option', { name: 'Well-drained' })).toBeVisible();
  expect(screen.getByRole('group', { name: 'Light' }).getByRole('option').elements()).toHaveLength(
    2,
  );
});

test('a read-only select opens but its selection cannot change', async () => {
  const screen = await render(MultiSelectFixture, { values: ['Moist'], readonly: true });

  const trigger = screen.getByRole('combobox', { name: 'Growing conditions' });
  await expect.element(trigger).toHaveAttribute('aria-readonly', 'true');
  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole('option', { name: 'Full sun' }));
  await userEvent.click(screen.getByRole('option', { name: 'Moist' }));

  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Moist');
  await expect
    .element(screen.getByRole('option', { name: 'Moist' }))
    .toHaveAttribute('aria-selected', 'true');
});

test('a required select stops the form submitting until something is chosen', async () => {
  const onSubmitted = vi.fn<(data: FormData) => void>();
  const screen = await render(MultiSelectFixture, { required: true, onSubmitted });

  const trigger = screen.getByRole('combobox', { name: /Growing conditions/ });
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSubmitted).not.toHaveBeenCalled();
  await expect.element(trigger).toHaveFocus();

  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole('option', { name: 'Moist' }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSubmitted.mock.calls[0]?.[0]?.getAll('conditions')).toEqual(['Moist']);
});

test('type="single" picks one value, closes on the pick, and posts it', async () => {
  const onSubmitted = vi.fn<(data: FormData) => void>();
  const screen = await render(MultiSelectFixture, { type: 'single', onSubmitted });

  const trigger = screen.getByRole('combobox', { name: 'Growing conditions' });
  await userEvent.click(trigger);
  await expect
    .element(screen.getByRole('listbox'))
    .not.toHaveAttribute('aria-multiselectable', 'true');
  await userEvent.click(screen.getByRole('option', { name: 'Part shade' }));

  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Part shade');
  await expect.element(trigger).toHaveTextContent('Part shade');
  await expect.element(screen.getByRole('listbox')).not.toBeInTheDocument();

  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole('option', { name: 'Moist' }));
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Moist');

  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSubmitted.mock.calls[0]?.[0].getAll('conditions')).toEqual(['Moist']);
});

test('type="single" with required blocks the form until a pick', async () => {
  const onSubmitted = vi.fn<(data: FormData) => void>();
  const screen = await render(MultiSelectFixture, { type: 'single', required: true, onSubmitted });

  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSubmitted).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole('combobox', { name: /Growing conditions/ }));
  await userEvent.click(screen.getByRole('option', { name: 'Full sun' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onSubmitted).toHaveBeenCalledOnce();
});

test('type="single": typing on the closed trigger selects the next match without opening', async () => {
  const screen = await render(MultiSelectFixture, { type: 'single' });
  const trigger = screen.getByRole('combobox', { name: 'Growing conditions' });

  instanceOf(trigger.element(), HTMLElement).focus();
  await userEvent.keyboard('m');

  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Moist');
  await expect.element(trigger).toHaveTextContent('Moist');
  await expect.poll(() => screen.getByRole('listbox').elements()).toHaveLength(0);
});

test('type="single" read-only: typing on the closed trigger changes nothing', async () => {
  const screen = await render(MultiSelectFixture, {
    type: 'single',
    value: 'Moist',
    readonly: true,
  });
  const trigger = screen.getByRole('combobox', { name: 'Growing conditions' });

  instanceOf(trigger.element(), HTMLElement).focus();
  await userEvent.keyboard('f');
  await settled();

  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Moist');
});

test('a long list shows a scroll arrow at whichever end has more options', async () => {
  const options = Array.from({ length: 40 }, (_, index) => `Bed ${index + 1}`);
  const screen = await render(MultiSelectFixture, { options });
  await userEvent.click(screen.getByRole('combobox', { name: 'Growing conditions' }));
  await expect.element(screen.getByRole('option', { name: 'Bed 1', exact: true })).toBeVisible();

  const listbox = screen.getByRole('listbox').element();
  const arrow = (end: 'up' | 'down') => listbox.querySelector(`[data-select-scroll-${end}-button]`);
  await expect.poll(() => arrow('down')).not.toBeNull();
  expect(arrow('up')).toBeNull();
  expect(arrow('down')).toHaveAttribute('aria-hidden', 'true');

  const viewport = instanceOf(listbox.querySelector('[data-select-viewport]'), HTMLElement);
  viewport.scrollTop = viewport.scrollHeight;
  viewport.dispatchEvent(new Event('scroll'));

  await expect.poll(() => arrow('up')).not.toBeNull();
  await expect.poll(() => arrow('down')).toBeNull();
});
