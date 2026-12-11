import { userEvent } from 'vite-plus/test/browser';
import { expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import RadioGroup from '../../src/lib/fields/RadioGroup.svelte';
import RadioGroupDirFixture from './fixtures/RadioGroupDirFixture.svelte';

const VISIBILITY = [
  { value: 'public', label: 'Anyone' },
  { value: 'followers', label: 'Followers' },
  { value: 'private', label: 'Only me' },
];

test('the legend names the radiogroup', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
  });

  await expect
    .element(screen.getByRole('radiogroup', { name: /Who can see this garden/ }))
    .toBeInTheDocument();
  expect(screen.getByRole('radio').elements()).toHaveLength(3);
});

test('the chosen value is the checked radio', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
    value: 'followers',
  });

  await expect.element(screen.getByRole('radio', { name: 'Followers' })).toBeChecked();
  await expect.element(screen.getByRole('radio', { name: 'Anyone' })).not.toBeChecked();
});

test('the group is ONE tab stop, and the arrow keys move within it', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
    value: 'public',
  });

  await userEvent.tab();
  await expect.element(screen.getByRole('radio', { name: 'Anyone' })).toHaveFocus();

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('radio', { name: 'Followers' })).toHaveFocus();
  await expect.element(screen.getByRole('radio', { name: 'Followers' })).toBeChecked();

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('radio', { name: 'Only me' })).toBeChecked();

  await userEvent.keyboard('{ArrowUp}');
  await expect.element(screen.getByRole('radio', { name: 'Followers' })).toBeChecked();
});

test('Tab leaves the group rather than walking through it', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
    value: 'public',
  });

  await userEvent.tab();
  await expect.element(screen.getByRole('radio', { name: 'Anyone' })).toHaveFocus();

  await userEvent.tab();
  await expect.element(screen.getByRole('radio', { name: 'Followers' })).not.toHaveFocus();
  await expect.element(screen.getByRole('radio', { name: 'Only me' })).not.toHaveFocus();
});

test('the hint and the errors describe the radiogroup, and required marks it', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
    hint: 'You can change this at any time.',
    errors: ['Choose who can see this garden.'],
    required: true,
  });

  const group = screen.getByRole('radiogroup', { name: /Who can see this garden/ }).element();
  expect((group.getAttribute('aria-describedby') ?? '').split(' ')).toHaveLength(2);
  expect(group.getAttribute('aria-required')).toBe('true');
  await expect.element(screen.getByRole('alert')).toHaveTextContent('Choose who can see');
});

test('bare strings become options, and a horizontal group says so', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Sort by',
    options: ['Newest', 'Oldest'],
    orientation: 'horizontal',
    value: 'Newest',
  });

  const group = screen.getByRole('radiogroup', { name: /Sort by/ });
  await expect.element(group).toHaveAttribute('aria-orientation', 'horizontal');
  await expect.element(screen.getByRole('radio', { name: 'Newest' })).toBeChecked();
});

test('a read-only group moves focus with the arrows but picks nothing', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
    value: 'public',
    readOnly: true,
  });

  await expect.element(screen.getByRole('radiogroup')).toHaveAttribute('aria-readonly', 'true');
  await userEvent.click(screen.getByRole('radio', { name: 'Followers' }));
  await expect.element(screen.getByRole('radio', { name: 'Anyone' })).toBeChecked();

  await userEvent.click(screen.getByRole('radio', { name: 'Anyone' }));
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('radio', { name: 'Followers' })).toHaveFocus();
  await userEvent.keyboard(' ');
  await expect.element(screen.getByRole('radio', { name: 'Anyone' })).toBeChecked();
});

test('a read-only option takes focus but cannot be picked, by click, Space or arrow', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY.map((option) =>
      option.value === 'followers' ? { ...option, readOnly: true } : option,
    ),
    value: 'public',
  });

  const followers = screen.getByRole('radio', { name: 'Followers' });
  await userEvent.click(followers);
  await expect.element(followers).not.toBeChecked();

  await userEvent.click(screen.getByRole('radio', { name: 'Anyone' }));
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(followers).toHaveFocus();
  await userEvent.keyboard(' ');
  await expect.element(followers).not.toBeChecked();
  await expect.element(screen.getByRole('radio', { name: 'Anyone' })).toBeChecked();

  await userEvent.keyboard('{ArrowDown}');
  await expect.element(screen.getByRole('radio', { name: 'Only me' })).toBeChecked();
});

test('Enter does not pick, as with a native radio', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
  });

  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('radio', { name: 'Anyone' })).not.toBeChecked();
});

test('aria-invalid sits on the radiogroup, not on each radio', async () => {
  const screen = await render(RadioGroup, {
    legend: 'Who can see this garden',
    options: VISIBILITY,
    errors: ['Choose who can see it.'],
  });

  await expect.element(screen.getByRole('radiogroup')).toHaveAttribute('aria-invalid', 'true');
  for (const radio of screen.getByRole('radio').elements())
    expect(radio.getAttribute('aria-invalid')).toBeNull();
});

test('in RTL, ← moves to the next radio and picks it', async () => {
  const screen = await render(RadioGroupDirFixture, {});

  await userEvent.click(screen.getByRole('radio', { name: 'Newest' }));
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(screen.getByRole('radio', { name: 'Oldest' })).toHaveFocus();
  await expect.element(screen.getByRole('radio', { name: 'Oldest' })).toBeChecked();
});
