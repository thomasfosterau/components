import type { Meta, StoryObj } from '@storybook/sveltekit';
import { seriesSpec, type ChartSeries } from '../spec/index.ts';
import Chart from '../svelte/Chart.svelte';

const MONTHS = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];

const series = (key: string, label: string, values: readonly number[]): ChartSeries => ({
  key,
  label,
  points: values.map((value, index) => ({ label: MONTHS[index] ?? '', value })),
});

const meta = {
  title: 'Charts/Chart',
  component: Chart,
  tags: ['autodocs'],
} satisfies Meta<typeof Chart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleLine: Story = {
  args: {
    spec: seriesSpec([series('all', 'Observations', [12, 19, 31, 27, 15, 22, 40])], 'line', {
      title: 'Observations recorded',
      description: 'Every observation on the account, by month.',
    }),
  },
};

export const FourSeries: Story = {
  tags: ['vrt'],
  args: {
    spec: seriesSpec(
      [
        series('flowering', 'Flowering', [4, 9, 18, 12, 3, 6, 21]),
        series('fruiting', 'Fruiting', [1, 3, 9, 14, 9, 4, 2]),
        series('pest', 'Pest', [6, 5, 3, 1, 2, 9, 12]),
        series('harvest', 'Harvest', [1, 2, 1, 0, 1, 3, 5]),
      ],
      'line',
      { title: 'Observations by kind' },
    ),
  },
};

export const Area: Story = {
  args: {
    spec: seriesSpec([series('rain', 'Rainfall', [41, 58, 62, 39, 24, 30, 55])], 'area', {
      title: 'Rainfall',
    }),
    formatValue: (value: number) => `${value} mm`,
  },
};

export const Bars: Story = {
  tags: ['vrt'],
  args: {
    spec: seriesSpec(
      [
        series('bed1', 'Bed 1', [2, 5, 11, 14, 9, 3, 1]),
        series('bed3', 'Bed 3', [1, 2, 6, 9, 12, 7, 2]),
      ],
      'bar',
      { title: 'Harvest weight by bed' },
    ),
    formatValue: (value: number) => `${value} kg`,
  },
};

export const WithTheTable: Story = {
  args: {
    spec: seriesSpec(
      [
        series('flowering', 'Flowering', [4, 9, 18, 12, 3, 6, 21]),
        series('fruiting', 'Fruiting', [1, 3, 9, 14, 9, 4, 2]),
      ],
      'line',
      { title: 'Observations by kind', tableLabel: 'Observations by kind and month' },
    ),
    showTable: true,
  },
};

export const PastTheSlotCap: Story = {
  args: {
    spec: seriesSpec(
      [
        series('a', 'Flowering', [4, 9, 18, 12, 3, 6, 21]),
        series('b', 'Fruiting', [1, 3, 9, 14, 9, 4, 2]),
        series('c', 'Pest', [6, 5, 3, 1, 2, 9, 12]),
        series('d', 'Harvest', [1, 2, 1, 0, 1, 3, 5]),
        series('e', 'Other', [2, 2, 4, 3, 2, 1, 6]),
      ],
      'line',
      {
        title: 'Five series is a design problem',
        description: 'The fifth draws in the neutral slot; fold it into an “other” series instead.',
      },
    ),
  },
};

export const CopyIsAProp: Story = {
  args: {
    spec: seriesSpec(
      [
        series('a', 'Floraison', [4, 9, 18, 12, 3, 6, 21]),
        series('b', 'Fructification', [1, 3, 9, 14, 9, 4, 2]),
      ],
      'line',
      {
        title: 'Observations par type',
        legendLabel: 'Types d’observation',
        tableLabel: 'Observations par type et par mois',
        categoryLabel: 'Mois',
      },
    ),
    showTable: true,
  },
};

export const Empty: Story = {
  args: { spec: seriesSpec([], 'line', { title: 'Nothing recorded yet' }) },
};
