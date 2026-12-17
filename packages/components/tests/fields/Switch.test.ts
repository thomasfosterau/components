import { userEvent } from 'vite-plus/test/browser';
import { expect, test, vi } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import Switch from '../../src/lib/fields/Switch.svelte';

test('is a switch named by its label', async () => {
  const screen = await render(Switch, { label: 'Email me a weekly summary' });

  const control = screen.getByRole('switch', { name: 'Email me a weekly summary' });
  await expect.element(control).toBeInTheDocument();
  await expect.element(control).not.toBeChecked();
});

test('the description is reached through aria-describedby, not folded into the name', async () => {
  const screen = await render(Switch, {
    label: 'Notify this browser',
    description: 'Only this browser is registered.',
  });

  const control = screen.getByRole('switch');
  await expect.element(control).toHaveAccessibleName('Notify this browser');
  await expect.element(control).toHaveAccessibleDescription('Only this browser is registered.');
});

test('with no onCheckedRequest it simply follows the click', async () => {
  const screen = await render(Switch, { label: 'Email me a weekly summary' });

  const control = screen.getByRole('switch');
  await userEvent.click(control);
  await expect.element(control).toBeChecked();

  await userEvent.click(control);
  await expect.element(control).not.toBeChecked();
});

test('Space toggles it from the keyboard', async () => {
  const screen = await render(Switch, { label: 'Email me a weekly summary' });

  await userEvent.tab();
  const control = screen.getByRole('switch');
  await expect.element(control).toHaveFocus();

  await userEvent.keyboard(' ');
  await expect.element(control).toBeChecked();
});

test('onCheckedRequest is asked for the NEXT state', async () => {
  const onCheckedRequest = vi.fn<(next: boolean) => Promise<boolean> | boolean>(() => true);
  const screen = await render(Switch, { label: 'Notify this browser', onCheckedRequest });

  await userEvent.click(screen.getByRole('switch'));

  expect(onCheckedRequest).toHaveBeenCalledWith(true);
  await expect.element(screen.getByRole('switch')).toBeChecked();
});

test('an onCheckedRequest that returns false leaves the switch OFF — no lying control', async () => {
  const onCheckedRequest = vi.fn<(next: boolean) => Promise<boolean> | boolean>(async () => false);
  const screen = await render(Switch, { label: 'Notify this browser', onCheckedRequest });

  const control = screen.getByRole('switch');
  await userEvent.click(control);

  expect(onCheckedRequest).toHaveBeenCalledWith(true);
  await expect.element(control).not.toBeChecked();
});

test('an onCheckedRequest that refuses to turn OFF leaves the switch on', async () => {
  const onCheckedRequest = vi.fn<(next: boolean) => Promise<boolean> | boolean>(async () => true);
  const screen = await render(Switch, {
    label: 'Notify this browser',
    checked: true,
    onCheckedRequest,
  });

  const control = screen.getByRole('switch');
  await userEvent.click(control);

  expect(onCheckedRequest).toHaveBeenCalledWith(false);
  await expect.element(control).toBeChecked();
});

test('a thrown onCheckedRequest is treated as a refusal', async () => {
  const onCheckedRequest = vi.fn<(next: boolean) => Promise<boolean> | boolean>(() => {
    throw new Error('the stage has no keys');
  });
  const screen = await render(Switch, { label: 'Notify this browser', onCheckedRequest });

  const control = screen.getByRole('switch');
  await userEvent.click(control);

  await expect.element(control).not.toBeChecked();
});

test('read-only: focusable and announced, but a click or Space changes nothing', async () => {
  const onCheckedRequest = vi.fn<(next: boolean) => boolean>(() => true);
  const screen = await render(Switch, {
    label: 'Email me a weekly summary',
    readOnly: true,
    onCheckedRequest,
  });

  const control = screen.getByRole('switch');
  await expect.element(control).toHaveAttribute('aria-readonly', 'true');
  await userEvent.click(control);
  await expect.element(control).toHaveFocus();
  await userEvent.keyboard(' ');

  await expect.element(control).not.toBeChecked();
  expect(onCheckedRequest).not.toHaveBeenCalled();
});

test('required is announced', async () => {
  const screen = await render(Switch, { label: 'Accept the terms', required: true });

  await expect.element(screen.getByRole('switch')).toHaveAttribute('aria-required', 'true');
});

test('uncheckedValue is submitted only while the switch is off', async () => {
  const screen = await render(Switch, {
    label: 'Email me a weekly summary',
    name: 'weekly',
    uncheckedValue: 'no',
  });
  const hidden = () => screen.container.querySelector('input[type="hidden"][name="weekly"]');

  expect(hidden()?.getAttribute('value')).toBe('no');
  await userEvent.click(screen.getByRole('switch'));
  expect(hidden()).toBeNull();
});
