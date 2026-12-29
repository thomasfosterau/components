# Charts

> [!CAUTION]
> `@thomasfosterau/components/charts` is deprecated in 0.13.0 and will be removed in 0.14.0. Use `@thomasfosterau/charts/svelte` instead.

`seriesSpec` migrates the old `ChartSeries[]` and `ChartKind` props to a portable spec. Series `key` remains its identity, while series order picks its colour. The helper preserves the title, description, category label, table caption and legend label as JSON metadata. `formatValue` stays a prop of the Svelte renderer because a portable spec cannot contain a function.

```svelte
<script lang="ts">
  import { seriesSpec, type ChartSeries } from '@thomasfosterau/charts';
  import { Chart } from '@thomasfosterau/charts/svelte';

  const series: ChartSeries[] = [
    {
      key: 'flowering',
      label: 'Flowering',
      points: [
        { label: 'Sep', value: 4 },
        { label: 'Oct', value: 9 },
      ],
    },
    {
      key: 'pest',
      label: 'Pest',
      points: [
        { label: 'Sep', value: 6 },
        { label: 'Oct', value: 5 },
      ],
    },
  ];
  const spec = seriesSpec(series, 'bar', {
    title: 'Observations by kind',
    description: 'Observations by month',
    categoryLabel: 'Month',
  });
</script>

<Chart {spec} formatValue={(v) => `${v} kg`} showTable />
```

The Svelte interpreter draws one y axis and a zero-or-minimum baseline. It assigns `--color-chart-1…4` by series order without cycling, draws later series in `--color-neutral`, labels line and area end points for up to four series, and renders a named legend. Its data table is always present, visually hidden unless `showTable` is set; migrated specs retain categories as row headers and series as column headers.

## Chart palette rules

Series colours come from four validated custom properties in [`theme.css`](../src/lib/theme.css) (its "Categorical chart slots" block), `--color-chart-1…4`, assigned to series by order and never cycled.

- **Order is the safety mechanism.** The separation gates are measured on adjacent pairs, which is what a line, bar or stack actually puts side by side. Re-ordering the slots invalidates the measurement: slots 2 and 4 (indigo/blue) are ΔE 2.7 apart in light and 0.4 in dark under simulated dichromacy, i.e. no colour difference at all for that reader if put next to each other.
- **Four is the cap; three is the cap for a form that compares every pair at once** (a scatter, a choropleth, a pie), where even the best-separated pair (1↔3) falls to ΔE 4.9 under protanopia. A fifth series is a design problem: fold it into "other", or facet; never a generated hue. `Chart` draws a fifth in `--color-neutral` and names it in the legend.
- **Status colours are not series colours.** Slot 3 is amber-600, not the amber-500 that is `--color-warning`, so a series can never impersonate a state.
- **The data table is always in the DOM.** `Chart`'s table is present regardless of `showTable`: colour is the fast path, never the only one.

A consumer replacing `theme.css`'s two themes must replace all four chart slots with their own measured set, in the same order.
