# @thomasfosterau/charts

A portable, renderer-agnostic charting system built around a durable chart specification: the spec and its JSON Schema, a pure TypeScript geometry core, and interpreters for Svelte, effect-richtext and Vega-Lite.

`seriesSpec` migrates the deprecated `@thomasfosterau/components/charts` series props to this spec. The Svelte interpreter uses the theme's four chart slots without cycling, with a neutral overflow, and provides legends, direct series labels and an always-present, optionally visible data table.

## Install

```sh
pnpm add @thomasfosterau/charts
```

The package is ESM-only. The spec, core and Vega-Lite entries need nothing else. The framework entries need their framework, declared as an optional peer: `svelte` (`^5.40.0`) for `/svelte`, and `@thomasfosterau/effect-richtext` (`^0.3.0`, with its `effect` peer) for `/richtext`.

## Example

```ts
import { parseSpec } from '@thomasfosterau/charts';
import { computeContext } from '@thomasfosterau/charts/core';

const spec = parseSpec({
  specVersion: '1.1',
  mark: 'bar',
  encoding: {
    x: { field: 'fruit', type: 'nominal' },
    y: { field: 'count', type: 'quantitative' },
  },
  data: {
    values: [
      { fruit: 'apple', count: 3 },
      { fruit: 'pear', count: 5 },
    ],
  },
});

const context = computeContext(spec, { width: 640, height: 360 });
context.geometry; // bars in plot coordinates, ready for any renderer
```

In Svelte, `<Chart {spec} />` from `@thomasfosterau/charts/svelte` renders the same spec as SVG.

```ts
import { seriesSpec } from '@thomasfosterau/charts';
import { Chart } from '@thomasfosterau/charts/svelte';

const spec = seriesSpec(series, 'bar', {
  title: 'Observations by kind',
  description: 'Observations by month',
  categoryLabel: 'Month',
});
```

Formatter functions remain renderer props so the spec stays JSON. Format values and reveal the table with:

```svelte
<Chart {spec} formatValue={(value) => `${value} kg`} showTable />
```

## Entry points

| Entry | What | Peer to install |
| --- | --- | --- |
| `@thomasfosterau/charts` | The portable spec: types, `parseSpec` / `validateSpec` / `encodeSpec`, `ganttSpec`, `seriesSpec` | none |
| `@thomasfosterau/charts/core` | Pure geometry core: `computeContext`, `resolveChart`, scales, ticks, data tables | none |
| `@thomasfosterau/charts/svelte` | Svelte 5 `Chart` component, SSR-compatible, shipped as `.svelte` source | `svelte` |
| `@thomasfosterau/charts/richtext` | Chart node, edit-time NodeView and a DOM-free SVG string renderer for effect-richtext | `@thomasfosterau/effect-richtext` |
| `@thomasfosterau/charts/vega` | Spec to Vega-Lite emitter | none |
| `@thomasfosterau/charts/schema.json` | The JSON Schema (draft 2020-12) | none |

## Docs

- [Chart spec](https://github.com/thomasfosterau/components/blob/trunk/packages/charts/docs/spec.md): architecture, invariants, example specs (line, Gantt, taxonomy) and the versioning rule.
- API reference: the TSDoc on each export, which your editor shows on hover and which ships in the published `.d.ts`. Per-entry usage examples are in the chart spec guide.
- [Capability matrix](https://github.com/thomasfosterau/components/blob/trunk/packages/charts/docs/capability-matrix.md): which interpreters honour which spec fields, and how each degrades.
- Contributing: the [root README](https://github.com/thomasfosterau/components/blob/trunk/README.md) and [AGENTS.md](https://github.com/thomasfosterau/components/blob/trunk/packages/charts/AGENTS.md).

## License

MIT © Thomas Foster
