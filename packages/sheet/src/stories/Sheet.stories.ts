import type { Meta, StoryObj } from '@storybook/sveltekit';
import Sheet from '../lib/Sheet.svelte';
import { createSheet } from '../lib/model.ts';

const budget = () =>
  createSheet({
    rows: 40,
    columns: 8,
    cells: {
      A1: 'Item',
      B1: 'Quantity',
      C1: 'Price',
      D1: 'Cost',
      A2: 'Seeds',
      B2: 6,
      C2: 3.5,
      D2: '=B2*C2',
      A3: 'Compost',
      B3: 2,
      C3: 18,
      D3: '=B3*C3',
      A4: 'Stakes',
      B4: 20,
      C4: 0.8,
      D4: '=B4*C4',
      A6: 'Total',
      D6: '=SUM(D2:D4)',
      A7: 'Average',
      D7: '=ROUND(AVERAGE(D2:D4), 2)',
      A8: 'Per seed',
      D8: '=D2/0',
    },
  });

/** A budget with formulas, a frozen header row and an error value. */
const meta = {
  title: 'Data/Sheet',
  component: Sheet,
  tags: ['autodocs'],
  args: { sheet: budget(), label: 'Garden budget', style: 'height: 420px' },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Budget: Story = {};

export const FrozenColumn: Story = { args: { sheet: budget(), frozen: { rows: 1, columns: 1 } } };

export const ReadOnly: Story = { args: { sheet: budget(), readonly: true } };

/** Ten thousand rows by fifty columns: only the cells in view are drawn. */
export const Large: Story = {
  args: { sheet: createSheet({ rows: 10_000, columns: 50 }), label: 'Large sheet' },
};

export const NoFormulaBar: Story = { args: { sheet: budget(), formulaBar: false } };
