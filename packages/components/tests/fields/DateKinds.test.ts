import * as DateTime from 'effect/DateTime';
import { CalendarDate } from '@internationalized/date';
import { userEvent } from 'vite-plus/test/browser';
import { assert, expect, test } from 'vite-plus/test';
import { render } from 'vitest-browser-svelte';
import DateKindsFixture from './fixtures/DateKindsFixture.svelte';

const pick = async (container: HTMLElement, day: number): Promise<void> => {
  const match = [...container.querySelectorAll<HTMLElement>('[data-bits-day]')].find(
    (element) =>
      element.textContent?.trim() === String(day) && !element.hasAttribute('data-outside-month'),
  );
  assert(match !== undefined, `no day ${day}`);
  await userEvent.click(match);
};

test('a DateTime in gives a DateTime at midnight UTC back, and day callbacks get DateTimes', async () => {
  const kinds: string[] = [];
  const screen = await render(DateKindsFixture, {
    initial: DateTime.makeUnsafe({ year: 2026, month: 10, day: 23 }),
    month: DateTime.makeUnsafe({ year: 2026, month: 10, day: 1 }),
    onDay: (kind: string) => kinds.push(kind),
  });

  await pick(screen.container, 30);
  await expect
    .element(screen.getByTestId('bound'))
    .toHaveTextContent('DateTime 2026-10-30T00:00:00.000Z');
  expect(kinds.length).toBeGreaterThan(0);
  expect(kinds.filter((kind) => kind !== 'DateTime')).toEqual([]);
});

test('a zoned DateTime keeps its own calendar day and its zone', async () => {
  // 8 am on the 24th in Melbourne is still the 23rd in UTC.
  const initial = DateTime.makeZonedUnsafe(
    { year: 2026, month: 10, day: 24, hour: 8 },
    { timeZone: 'Australia/Melbourne', adjustForTimeZone: true },
  );
  const screen = await render(DateKindsFixture, { initial, month: initial });

  const selected = screen.container.querySelector('[data-bits-day][data-selected]');
  expect(selected?.textContent?.trim()).toBe('24');
  await pick(screen.container, 25);
  await expect
    .element(screen.getByTestId('bound'))
    .toHaveTextContent('DateTime 2026-10-25T00:00:00.000+11:00[Australia/Melbourne]');
});

test('a Date in gives a Date at local midnight back', async () => {
  const screen = await render(DateKindsFixture, {
    initial: new Date(2026, 9, 23, 15),
    month: new Date(2026, 9, 1),
  });

  await pick(screen.container, 5);
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('Date 2026-10-5 0h');
});

test('an ISO string in gives an ISO string back', async () => {
  const kinds: string[] = [];
  const screen = await render(DateKindsFixture, {
    initial: '2026-10-23',
    month: '2026-10-01',
    onDay: (kind: string) => kinds.push(kind),
  });

  await pick(screen.container, 9);
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('string 2026-10-09');
  expect(kinds.length).toBeGreaterThan(0);
  expect(kinds.filter((kind) => kind !== 'string')).toEqual([]);
});

test('a DateValue in gives a DateValue back', async () => {
  const screen = await render(DateKindsFixture, {
    initial: new CalendarDate(2026, 10, 23),
    month: new CalendarDate(2026, 10, 1),
  });

  await pick(screen.container, 2);
  await expect.element(screen.getByTestId('bound')).toHaveTextContent('DateValue 2026-10-02');
});

test('an empty value comes back as a DateTime by default, or in the valueType asked for', async () => {
  const byDefault = await render(DateKindsFixture, {});
  await pick(byDefault.container, 15);
  await expect
    .element(byDefault.getByTestId('bound'))
    .toHaveTextContent(/^DateTime \d{4}-\d{2}-15T00:00:00\.000Z$/);
  await byDefault.unmount();

  const iso = await render(DateKindsFixture, { valueType: 'iso' });
  await pick(iso.container, 15);
  await expect.element(iso.getByTestId('bound')).toHaveTextContent(/^string \d{4}-\d{2}-15$/);
});
