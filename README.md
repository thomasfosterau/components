# components

Accessible Svelte 5 components on Tailwind CSS 4, daisyUI 5 and bits-ui, plus Mapbox and MapLibre companions, a portable chart spec and a data import mapper. Extracted from Thomas Foster's own apps and published to keep them in sync.

> [!CAUTION]
> Experimental and pre-1.0: the API may change in any release. Largely written with Claude Code.

## Packages

| Package | What it is |
| --- | --- |
| [`@thomasfosterau/components`](packages/components/README.md) | Accessible UI primitives, engine-neutral maps and plan editing: daisyUI for styling, bits-ui for interaction, every string a prop. |
| [`@thomasfosterau/components-mapbox`](packages/mapbox/README.md) | The Mapbox GL engine, static maps and compatibility exports. `mapbox-gl` is a required peer. |
| [`@thomasfosterau/components-maplibre`](packages/maplibre/README.md) | The MapLibre GL engine, for any style URL without an account. `maplibre-gl` is a required peer. Not yet on npm. |
| [`@thomasfosterau/components-code`](packages/code/README.md) | A CodeMirror 6 code field and diff view, with inline diagnostics and opt-in languages. Not yet on npm. |
| [`@thomasfosterau/components-pdf`](packages/pdf/README.md) | An accessible PDF viewer on pdf.js. `pdfjs-dist` is a required peer. Not yet on npm. |
| [`@thomasfosterau/components-sheet`](packages/sheet/README.md) | An accessible spreadsheet grid with formulas, keyboard selection, clipboard, undo, CSV and XLSX. Not yet on npm. |
| [`@thomasfosterau/charts`](packages/charts/README.md) | A renderer-agnostic chart spec, its JSON Schema, and Svelte, ProseMirror and Vega-Lite interpreters. |
| [`@thomasfosterau/components-import`](packages/import/README.md) | Maps a user's table onto an app's Effect Schema, headless or through a Svelte `ImportMapper`. |

## Usage

```sh
pnpm add @thomasfosterau/components
```

```svelte
<script lang="ts">
  import { Button } from '@thomasfosterau/components';
</script>

<Button onclick={() => alert('Hi')}>Say hi</Button>
```

Tailwind and theme setup are in the [getting-started guide](packages/components/docs/getting-started.md); each package README links its guides.

## More

- [Storybook](https://thomasfosterau.github.io/components/): every component's stories, built from `trunk`
- [Contributing](docs/CONTRIBUTING.md), [publishing](docs/PUBLISHING.md), [security](docs/SECURITY.md)
- [MIT licence](LICENSE.md)
