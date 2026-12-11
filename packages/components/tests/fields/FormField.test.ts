import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import FormFieldFixture from './fixtures/FormFieldFixture.svelte';
import FormFieldHelpFixture from './fixtures/FormFieldHelpFixture.svelte';
import FormFieldNativeFixture from './fixtures/FormFieldNativeFixture.svelte';
import FormFieldRoleFixture from './fixtures/FormFieldRoleFixture.svelte';
import FormFieldStateFixture from './fixtures/FormFieldStateFixture.svelte';

/**
 * The wiring is the whole component: one `id` becomes the label's `for`, the
 * control's `aria-describedby` and `aria-invalid`, and the error region's
 * `id`. These pin every strand of it.
 */

test('the label names the control through for/id', async () => {
  const screen = await render(FormFieldFixture, { id: 'taxon-name', label: 'Scientific name' });

  const input = screen.getByRole('textbox', { name: 'Scientific name' });
  await expect.element(input).toHaveAttribute('id', 'taxon-name');
});

test('an id is minted when none is given, and still ties label to control', async () => {
  const screen = await render(FormFieldFixture, { label: 'Scientific name' });

  const input = screen.getByRole('textbox', { name: 'Scientific name' }).element();
  const label = screen.container.querySelector('label');

  expect(input.id).not.toBe('');
  expect(label?.getAttribute('for')).toBe(input.id);
});

test('aria-describedby lists the hint id, and there is no error state', async () => {
  const screen = await render(FormFieldFixture, {
    id: 'taxon-name',
    label: 'Scientific name',
    hint: 'Genus and species, as published.',
  });

  const input = screen.getByRole('textbox', { name: 'Scientific name' });
  await expect.element(input).toHaveAttribute('aria-describedby', 'taxon-name-hint');
  await expect.element(input).not.toHaveAttribute('aria-invalid');
  await expect
    .element(screen.getByText('Genus and species, as published.'))
    .toHaveAttribute('id', 'taxon-name-hint');
});

test('aria-describedby lists BOTH the hint and the error ids, in reading order', async () => {
  const screen = await render(FormFieldFixture, {
    id: 'taxon-name',
    label: 'Scientific name',
    hint: 'Genus and species, as published.',
    errors: ['That name is already recorded.'],
  });

  const input = screen.getByRole('textbox', { name: 'Scientific name' });
  await expect
    .element(input)
    .toHaveAttribute('aria-describedby', 'taxon-name-hint taxon-name-error');
  await expect.element(input).toHaveAttribute('aria-invalid', 'true');
});

test('the errors are one alert region holding one paragraph per message', async () => {
  const screen = await render(FormFieldFixture, {
    id: 'taxon-name',
    label: 'Scientific name',
    errors: ['The genus must be capitalised.', 'The epithet must not be.'],
  });

  const alert = screen.getByRole('alert');
  await expect.element(alert).toHaveAttribute('id', 'taxon-name-error');
  expect(alert.element().querySelectorAll('p')).toHaveLength(2);
  await expect.element(alert).toHaveTextContent('The genus must be capitalised.');
  await expect.element(alert).toHaveTextContent('The epithet must not be.');
});

test('no errors means no alert region at all', async () => {
  const screen = await render(FormFieldFixture, { label: 'Scientific name' });

  expect(screen.getByRole('alert').elements()).toHaveLength(0);
});

test('required puts the requiredLabel in the accessible name and the * out of it', async () => {
  const screen = await render(FormFieldFixture, {
    label: 'Scientific name',
    required: true,
  });

  const input = screen.getByRole('textbox');
  await expect.element(input).toHaveAccessibleName('Scientific name (required)');
  await expect.element(input).toBeRequired();
});

test('requiredLabel is a prop', async () => {
  const screen = await render(FormFieldFixture, {
    label: 'Scientific name',
    required: true,
    requiredLabel: 'must be filled in',
  });

  await expect
    .element(screen.getByRole('textbox'))
    .toHaveAccessibleName('Scientific name must be filled in');
});

test('the label carries the `labelId` it hands the control, and a labelable control ignores it', async () => {
  const screen = await render(FormFieldFixture, { id: 'taxon-name', label: 'Scientific name' });

  expect(screen.container.querySelector('label')?.id).toBe('taxon-name-label');
  // Named by `for`; `labelId` is not leaked onto the input as an attribute.
  const input = screen.getByRole('textbox', { name: 'Scientific name' }).element();
  expect(input.hasAttribute('labelid')).toBe(false);
  expect(input.hasAttribute('aria-labelledby')).toBe(false);
});

test('a role-based control is named through `labelId`', async () => {
  const screen = await render(FormFieldRoleFixture, {});

  await expect.element(screen.getByRole('slider', { name: 'Hours of sun' })).toBeInTheDocument();
  await expect.element(screen.getByRole('radiogroup', { name: 'Watering' })).toBeInTheDocument();
});

test('a click on the label focuses a focusable non-labelable control', async () => {
  const screen = await render(FormFieldRoleFixture, {});

  await screen.getByText('Hours of sun').click();
  await expect.element(screen.getByRole('slider', { name: 'Hours of sun' })).toHaveFocus();
});

test('a click on the label focuses a roving group’s current tab stop', async () => {
  const screen = await render(FormFieldRoleFixture, {});

  await screen.getByText('Watering').click();
  await expect.element(screen.getByRole('radio', { name: 'Weekly' })).toHaveFocus();
});

test('help sits beside the label, not inside it, and the label still focuses the input', async () => {
  const screen = await render(FormFieldHelpFixture);

  const help = screen.getByRole('button', { name: 'Information: Hardiness zone' }).element();
  expect(help.closest('label')).toBeNull();
  await expect.element(screen.getByRole('textbox', { name: 'Zone' })).toBeInTheDocument();

  await screen.getByText('Zone', { exact: true }).click();
  await expect.element(screen.getByRole('textbox', { name: 'Zone' })).toHaveFocus();
});

test('the root reports focused, touched, dirty and filled as data attributes', async () => {
  const screen = await render(FormFieldStateFixture, {});
  const field = screen.getByTestId('field');
  const input = screen.getByRole('textbox', { name: 'Common name' });

  await expect.element(field).not.toHaveAttribute('data-filled');
  await userEvent.click(input);
  await expect.element(field).toHaveAttribute('data-focused');
  await expect.element(field).not.toHaveAttribute('data-touched');
  await userEvent.keyboard('Dog rose');
  await expect.element(field).toHaveAttribute('data-dirty');
  await expect.element(field).toHaveAttribute('data-filled');

  await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));
  await expect.element(field).not.toHaveAttribute('data-focused');
  await expect.element(field).toHaveAttribute('data-touched');
});

test('focus moving into a popup the control owns does not touch the field', async () => {
  const screen = await render(FormFieldStateFixture, {});
  const field = screen.getByTestId('field');

  await userEvent.click(screen.getByRole('textbox', { name: 'Common name' }));
  await userEvent.click(screen.getByRole('button', { name: 'Dog rose' }));

  await expect.element(field).toHaveAttribute('data-focused');
  await expect.element(field).not.toHaveAttribute('data-touched');
});

test('showErrors="touched" holds errors back until the field is left or touched is set', async () => {
  const screen = await render(FormFieldStateFixture, {
    errors: ['Enter a name.'],
    showErrors: 'touched',
  });
  const input = screen.getByRole('textbox', { name: 'Common name' });

  expect(screen.getByRole('alert').elements()).toHaveLength(0);
  await expect.element(input).not.toHaveAttribute('aria-invalid');
  await userEvent.click(screen.getByRole('button', { name: 'Submit' }));

  await expect.element(screen.getByRole('alert')).toHaveTextContent('Enter a name.');
  await expect.element(input).toHaveAttribute('aria-invalid', 'true');
});

test('validate: nothing on a pristine field; leaving it empty shows the browser’s message', async () => {
  const screen = await render(FormFieldNativeFixture);
  const email = screen.getByRole('textbox', { name: /Email/ });

  await expect.element(email).not.toHaveAttribute('aria-invalid', 'true');
  expect(
    screen
      .getByRole('alert')
      .elements()
      .every((alert) => alert.textContent?.trim() === ''),
  ).toBe(true);

  await userEvent.click(email);
  await userEvent.tab();
  await expect.element(email).toHaveAttribute('aria-invalid', 'true');
  const input = email.element();
  const message = input instanceof HTMLInputElement ? input.validationMessage : '';
  expect(message).not.toBe('');
  await expect.element(email).toHaveAccessibleDescription(message);
});

test('validate: the message waits for leaving, and clears once the value is valid', async () => {
  const screen = await render(FormFieldNativeFixture);
  const email = screen.getByRole('textbox', { name: /Email/ });

  await userEvent.type(email, 'rosa');
  // Still typing: nothing announced yet.
  await expect.element(email).not.toHaveAttribute('aria-invalid', 'true');
  await userEvent.tab();
  await expect.element(email).toHaveAttribute('aria-invalid', 'true');

  await userEvent.click(email);
  await userEvent.type(email, '@example.org');
  await expect.element(email).not.toHaveAttribute('aria-invalid', 'true');
  await expect.element(email).not.toHaveAccessibleDescription(/./);
});

test('validate: app errors win over the native message', async () => {
  const screen = await render(FormFieldNativeFixture, { errors: ['Already taken'] });
  const email = screen.getByRole('textbox', { name: /Email/ });

  await userEvent.click(email);
  await userEvent.tab();
  await expect.element(email).toHaveAccessibleDescription('Already taken');
});

test('validate: a submit shows every failure and focuses the first invalid field, without submitting', async () => {
  const screen = await render(FormFieldNativeFixture);

  await userEvent.click(screen.getByRole('button', { name: 'Send' }));

  const email = screen.getByRole('textbox', { name: /Email/ });
  await expect.element(email).toHaveFocus();
  await expect.element(email).toHaveAttribute('aria-invalid', 'true');
  await expect
    .element(screen.getByRole('textbox', { name: /Phone/ }))
    .toHaveAttribute('aria-invalid', 'true');
  await expect
    .element(screen.getByRole('textbox', { name: 'Name' }))
    .not.toHaveAttribute('aria-invalid', 'true');
  await expect.element(screen.getByTestId('submitted')).toHaveTextContent('no');
});

test('without validate, native constraints add nothing', async () => {
  const screen = await render(FormFieldNativeFixture, { validate: false });
  const email = screen.getByRole('textbox', { name: /Email/ });

  await userEvent.click(email);
  await userEvent.tab();
  await expect.element(email).not.toHaveAttribute('aria-invalid', 'true');
});
