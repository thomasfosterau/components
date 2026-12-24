import { expect, test } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import { createSheet } from '../src/lib/model.ts';
import SheetFixture from './fixtures/SheetFixture.svelte';

const setup = async (cells: Record<string, string | number> = {}, rows = 20, columns = 8) => {
  const sheet = createSheet({ rows, columns, cells });
  const screen = await render(SheetFixture, { sheet });
  const grid = screen.getByRole('grid', { name: 'Budget' });
  await userEvent.click(grid.getByRole('gridcell').first());
  return { sheet, screen, grid };
};

/** A paste or copy event carrying `data`: a constructed ClipboardEvent's data can't be read in Firefox. */
const clipboardEvent = (type: 'copy' | 'paste', data: DataTransfer): Event => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: data });
  return event;
};

const activeCell = (grid: Element): HTMLElement | null => {
  const id = grid.getAttribute('aria-activedescendant');
  return id === null ? null : document.getElementById(id);
};

test('a typed formula shows its value, and the cell describes the formula', async () => {
  const { sheet, screen, grid } = await setup({ B2: 4, C2: 5 });
  await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}{ArrowRight}');
  await userEvent.keyboard('=B2*C2{Enter}');

  expect(sheet.get('D2')).toBe(20);
  await expect.element(grid.getByText('20')).toBeInTheDocument();
  const d2 = document.querySelector<HTMLElement>('[data-row="1"][data-column="3"]');
  expect(d2?.getAttribute('aria-description')).toBe('D2. Formula: =B2*C2');
  await expect.element(screen.getByRole('status')).toHaveTextContent('D2: 20');
});

test('Shift+arrows extend the selection and announce it', async () => {
  const { screen, grid } = await setup();
  await userEvent.keyboard('{ArrowDown}{ArrowRight}{Shift>}{ArrowRight}{ArrowRight}{/Shift}');

  await expect.element(screen.getByRole('status')).toHaveTextContent('B2 to D2 selected, 3 cells');
  await expect
    .element(screen.getByRole('textbox', { name: 'Cell reference' }))
    .toHaveValue('B2:D2');
  expect(grid.element().querySelectorAll('[aria-selected="true"]')).toHaveLength(3);
});

test('pastes tab-separated text from the active cell, and copies the selection back', async () => {
  const { sheet, grid } = await setup();
  const paste = new DataTransfer();
  paste.setData('text/plain', '1\t2\t3\n4\t5\t6');
  grid.element().dispatchEvent(clipboardEvent('paste', paste));

  expect([sheet.get('A1'), sheet.get('C1'), sheet.get('A2'), sheet.get('C2')]).toEqual([
    1, 3, 4, 6,
  ]);

  await userEvent.click(grid.getByRole('gridcell').first());
  await userEvent.keyboard('{Shift>}{ArrowRight}{ArrowDown}{/Shift}');
  const copy = new DataTransfer();
  grid.element().dispatchEvent(clipboardEvent('copy', copy));
  expect(copy.getData('text/plain')).toBe('1\t2\r\n4\t5');
});

test('a large sheet renders only the cells in view, and counts every row', async () => {
  const sheet = createSheet({ rows: 10_000, columns: 50 });
  const screen = await render(SheetFixture, { sheet });
  const grid = screen.getByRole('grid', { name: 'Budget' });

  await expect.element(grid).toHaveAttribute('aria-rowcount', '10001');
  await expect.element(grid).toHaveAttribute('aria-colcount', '51');
  expect(grid.element().querySelectorAll('[role="gridcell"]').length).toBeLessThan(200);
});

test('Ctrl+End jumps to the last cell, and the frozen header row stays rendered', async () => {
  const sheet = createSheet({ rows: 500, columns: 30, cells: { A1: 'Item', B1: 'Cost' } });
  const screen = await render(SheetFixture, { sheet, frozen: { rows: 1, columns: 1 } });
  const grid = screen.getByRole('grid', { name: 'Budget' });
  await userEvent.click(grid.getByRole('gridcell').first());
  await userEvent.keyboard('{Control>}{End}{/Control}');

  await expect.poll(() => activeCell(grid.element())?.dataset['row']).toBe('499');
  await expect.element(grid.getByText('Cost')).toBeInTheDocument();
  await expect.element(grid.getByText('Item')).toBeInTheDocument();
});

test('undo restores the cell, and fill down copies a formula with shifted references', async () => {
  const { sheet } = await setup({ A1: 1, A2: 2, A3: 3, B1: '=A1*10' });
  await userEvent.keyboard(
    '{ArrowRight}{Shift>}{ArrowDown}{ArrowDown}{/Shift}{Control>}d{/Control}',
  );
  expect([sheet.formula('B2'), sheet.get('B3')]).toEqual(['=A2*10', 30]);

  await userEvent.keyboard('{Control>}z{/Control}');
  expect(sheet.get('B3')).toBeNull();
});

test('error values are spelled out to assistive technology', async () => {
  const { screen } = await setup({ A1: 1, B1: '=A1/0' });
  await expect
    .element(screen.getByRole('gridcell', { name: 'Division by zero' }))
    .toHaveTextContent('#DIV/0!');
});

test('Escape cancels an edit and leaves the cell as it was', async () => {
  const { sheet } = await setup({ A1: 'kept' });
  await userEvent.keyboard('changed{Escape}');
  expect(sheet.get('A1')).toBe('kept');
});

test('the name box jumps to a typed reference, and Escape returns to the grid', async () => {
  const { screen, grid } = await setup();
  const nameBox = screen.getByRole('textbox', { name: 'Cell reference' });

  await userEvent.clear(nameBox);
  await userEvent.type(nameBox, 'C5{Enter}');
  expect(activeCell(grid.element())?.dataset).toMatchObject({ row: '4', column: '2' });
  expect(document.activeElement).toBe(grid.element());

  await userEvent.clear(nameBox);
  await userEvent.type(nameBox, 'Z99{Enter}');
  expect(document.activeElement).toBe(nameBox.element());
  await userEvent.keyboard('{Escape}');
  expect(document.activeElement).toBe(grid.element());
  await expect.element(nameBox).toHaveValue('C5');
});

test('the formula bar edits the active cell: Enter commits, Escape returns to the grid', async () => {
  const { sheet, screen, grid } = await setup({ A1: 2 });
  const bar = screen.getByRole('textbox', { name: 'Formula' });

  await userEvent.clear(bar);
  await userEvent.type(bar, '=A2+1{Enter}');
  expect(sheet.input('A1')).toBe('=A2+1');
  expect(sheet.get('A1')).toBe(1);

  await userEvent.click(bar);
  await userEvent.keyboard('{Escape}');
  expect(document.activeElement).toBe(grid.element());
});

test('fill, clear, select all, undo and redo from the keyboard', async () => {
  const { sheet, screen } = await setup({ A1: 1, B1: '=A1*2' });
  await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}{Control>}d{/Control}');
  expect([sheet.get('A2'), sheet.get('A3')]).toEqual([1, 1]);

  const b2 = document.querySelector<HTMLElement>('[data-row="1"][data-column="1"]');
  await userEvent.click(b2 ?? document.body);
  await userEvent.keyboard('{Control>}d{/Control}');
  expect(sheet.input('B2')).toBe('=A2*2');

  await userEvent.keyboard('{Control>}z{/Control}');
  expect(sheet.input('B2')).toBe('');
  await userEvent.keyboard('{Control>}y{/Control}');
  expect(sheet.input('B2')).toBe('=A2*2');

  await userEvent.keyboard('{ArrowUp}{Delete}');
  expect(sheet.input('B1')).toBe('');
  await userEvent.keyboard('{Control>}z{Shift>}z{/Shift}{/Control}');
  expect(sheet.input('B1')).toBe('');
  await userEvent.keyboard('{Control>}z{/Control}');
  expect(sheet.input('B1')).toBe('=A1*2');
  const c1 = document.querySelector<HTMLElement>('[data-row="0"][data-column="2"]');
  await userEvent.click(c1 ?? document.body);
  await userEvent.keyboard('{Control>}r{/Control}');
  expect(sheet.input('C1')).toBe('=B1*2');

  await userEvent.keyboard('{Control>}a{/Control}');
  await expect
    .element(screen.getByRole('textbox', { name: 'Cell reference' }))
    .toHaveValue('A1:H20');
});
