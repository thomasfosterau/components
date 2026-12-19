export const THEME_CHART_COLORS: ReadonlyArray<string> = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
];

export const NEUTRAL_CHART_COLOR = 'var(--color-neutral)';

export function themeChartColor(index: number): string {
  return THEME_CHART_COLORS[index] ?? NEUTRAL_CHART_COLOR;
}
