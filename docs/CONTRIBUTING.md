# Contributing

## Workflow

- Branch off `trunk` and open a pull request into `trunk`; it is squash-merged. Never commit to `trunk` directly.
- Open a draft PR as soon as you start, so others can see the work. Keep it free of conflicts (rebase onto `origin/trunk`; don't merge `trunk` in). Getting CI green is the author's job.
- Found something out of scope? File an issue and move on. Keep issue bodies evergreen: context, problem and suggested fix in the body, not in a trail of comments.
- Dependabot updates dependencies ([Dependencies](#dependencies)). Update one by hand only when your change needs it, or for the moves Dependabot can't make, which go in a PR from a new branch started from its PR's head (never push to a `dependabot/*` branch, which stops it rebasing; Dependabot closes its own PR once yours merges):
  - When a `toolchain` update bumps `vite-plus`: set the `vite` alias (`npm:@voidzero-dev/vite-plus-core@<version>`) to the same version, and the `.devcontainer/devcontainer.json` image tag with it.
  - `typescript` (TS6) and `@typescript/native` (TS7) are npm aliases: move them with `@effect/tsgo`, to versions its `components` table (`node_modules/@effect/tsgo/dist/effect-tsgo.cjs`) supports, or `pnpm install`'s `prepare` fails.

## Toolchain

[Vite+](https://viteplus.dev) (`vp`) manages Node, pnpm and every tool. Use `vp` rather than `pnpm`/`npx` (`vp exec <bin>`, `vp run <task>`); the exception is `pnpm changeset`. The release runs `vp run release` (`vp pm publish -r`, then `changeset git-tag`); `vp run release:dry-run` shows what it would publish.

- Every external version lives in the `pnpm-workspace.yaml` catalog; a `package.json` names only `catalog:`, `catalog:peers` or `workspace:*`, except that a companion package takes `@thomasfosterau/components` as a `workspace:^` peer (and a `workspace:*` dev dependency) so apps keep one copy and one context. After editing the catalog, run `vp install` and commit `pnpm-lock.yaml`.
- `vp install` also patches `tsc`/oxlint with `@effect/tsgo`.
- The browser suites need the exact Chromium the pinned `playwright` expects. Their tasks depend on the root `browser:install` task, which installs it on first use; set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a Chromium you already have instead. `TEST_BROWSER=firefox` or `TEST_BROWSER=webkit` runs them in that engine; CI runs all three on every PR.
- `vp install` also installs the git hooks: pre-commit runs `vp staged` (format and lint the staged files), then `vp run fallow:audit`.
- [Fallow](https://fallow.tools) checks dead code, duplication, complexity and the import boundaries (`.fallowrc.json`, `fallow-rules.json`). `vp run fallow:audit` audits your change against `origin/trunk` (after refreshing the coverage map it reads), and blocks the commit on a `fail` verdict. Its findings are guidance, not dogma, but the boundaries are real.

| Command | What it does |
| --- | --- |
| `vp check` | Format and lint (Oxfmt, type-aware Oxlint). `--fix` to fix. |
| `vp run check` | The type gate: svelte-check, and `tsc` for charts and import. |
| `vp run -r test:unit` | Every suite: Svelte packages in a headless browser (Chromium unless `TEST_BROWSER` says otherwise), charts and import under Node. |
| `vp run -r build` | Every package's `dist/`. |
| `vp run bundle:budgets` | Compiles every public entry as a consumer would and checks it against `bundle-budgets.json` (gzip ceiling, forbidden packages). `-- --write` resets the ceilings to today's sizes plus 10%. |
| `vp run -r publint` | publint over each packed package. |
| `vp run --filter ./packages/components storybook` | Storybook on port 6006 (`storybook:build` for the static build). |
| `vp run ci` | The package CI gates, in order; CI also runs zizmor separately over `.github`. |
| `vp run release:dry-run` | Builds every package and shows what `vp run release` would publish. |

## Coding guidelines

### Svelte packages

`dist/` is the product: `src/lib/` ships, nothing there may import `$app/*` or `$env/*` (a lint rule enforces it), and every emitted module must be side-effect free (`"sideEffects": false`).

- Svelte 5 runes and snippets only. Spread the rendered element's native attributes and merge `class` last (`class={['…', className]}`), so `id`, `aria-*` and `data-*` always reach the element.
- Prefer `$derived` (writable where the component edits it), event handlers, attachments (`{@attach}`) and `onMount` to `$effect`. Keep `$bindable` for `bind:value` / `bind:open`, the public API. The lint runs eslint-plugin-svelte's `recommended` preset as an oxlint JS plugin, which checks only the `<script>` blocks.
- Callback props: lower case only for a real DOM event that reaches the rendered element (`onclick`, `oninput`), typed as the DOM handler. Component state is reported by camelCase `on<Prop>Change`, named after the bindable prop (`value` → `onValueChange`, `checked` → `onCheckedChange`, `open` → `onOpenChange`); a callback whose result decides the new state is `on<Prop>Request` (`Switch`'s `onCheckedRequest`). Other component events are camelCase too (`onViewportChange`, `onInteract`, `onSettle`).
- Every string is a prop with an English default; accessible-name props end in `Label`. Links and locale come from `getComponentsContext()`.
- Optional props are `T | undefined` (`exactOptionalPropertyTypes` is on).
- daisyUI classes come from a literal lookup table (`Record<Variant, string>`), never a template string: Tailwind only sees complete class names. Use semantic tokens (`bg-base-200`), never raw colours.
- Anything with focus management or keyboard semantics builds on bits-ui. A popup that isn't a menu or listbox builds on `ui/Overlay.svelte` (a native `popover`), and a dialog on `feedback/NativeDialog.svelte` (a native `<dialog>`).
- Forced-colours mode (Windows High Contrast) repaints colours and drops `box-shadow`, so focus and selection can't rest on a background, a ring or a shadow alone. Hide an outline with `outline-hidden`, never `outline-none` (a test checks), which keeps it visible there; give `ring-*` or background states a `forced-colors:` border or outline in a system colour (`Highlight`, `CanvasText`). Where colour is the data (swatches, chart marks), set `forced-color-adjust-none` on the sample alone and draw its edge in a system colour. `tests/a11y/forced-colors.test.ts` emulates the mode.
- Accessible name, role and state are part of a component's API and are pinned by a browser test. Every component has a story (`src/stories/<family>/`) and a test (`tests/<family>/`).
- `.svelte` files are formatted by hand: two spaces, single quotes, semicolons.
- A component that needs a specific third-party dependency gets its own package (as `packages/mapbox` does for `mapbox-gl` and `packages/maplibre` for `maplibre-gl`).

### Effect

Use Effect wherever it makes the code better. The one rule: these packages must stay usable as a plain Svelte component library, so using them must not require writing Effect code, where practical. Effect's data types are welcome on public surfaces, and encouraged where they are more type-safe than the plain alternative: `DateTime` for dates and times, `BigDecimal` or `Duration` for numbers that need them. Where a prop takes one, it also takes a plain equivalent (a `Date` or ISO string, a `number`), and a bound value or callback gives back the kind the caller passed, so a consumer can use the component without importing `effect`. Effect's control types stay off public surfaces: `T | undefined` rather than `Option`, `(…, signal: AbortSignal) => Promise<T>` rather than an `Effect`, a returned or thrown error rather than an Effect error channel. Run the Effect inside and adapt at that edge, as `packages/import/src/svelte/session.ts` does. The exceptions are entries built for Effect apps: `packages/import`'s core, whose API is Effect, and `/entity-form`, which renders an Effect form definition. Importing `effect` from an entry that didn't before can turn an optional peer into a required one: check the package's `peerDependenciesMeta` and say so in the changeset.

In Effect code, use Effect idioms throughout and strongly prefer Effect v4's own modules (`Option`, `Array`, `Match`, `Schema`, `Stream`, tagged errors) over hand-rolled equivalents; convert existing code where practical. Exceptions: Svelte component code, non-Effect third-party APIs (adapt them at the edge), and hot paths where measured performance needs plain code. If you find non-idiomatic code you can't fix trivially, file an issue listing the sites and the idiomatic replacement.

The Effect lint rules apply to the files listed in `effectFiles` (root `vite.config.ts`); add a file there when it starts using Effect. They require namespace imports under the canonical aliases (`Arr`, `P`, `R`, `Str`, `Eq`, `Bool`), `Option` for absence, explicit construction instead of conditional empty spreads. Read `node_modules/effect/dist/*.d.ts` rather than guessing at an API.

### Comments

- A file-level comment only when it gives context the code can't, in under 50 words.
- Doc comments where they help a consumer's IntelliSense: a `<!-- @component … -->` line and a `/** … */` per prop (with `@defaultValue` where the destructuring sets one).
- Inline comments only for workarounds and non-obvious decisions.
- No references to issues, PRs or history in code or docs. Stable links to external docs are fine.

### Tests

Follow the shared [testing policy](https://github.com/thomasfosterau/create/blob/trunk/docs/testing.md). Test logic and behaviour that can regress: keyboard handling, focus, ARIA, edge cases. Don't test what the type system or a lint rule already guarantees, or trivial code. Tests import from `vite-plus/test` (Effect suites use `@effect/vitest`).

Every browser test passes in Chromium, Firefox and WebKit. A component that enhances where a feature is supported (anchor positioning, `appearance: base-select`, scroll-state queries) has a test of what holds without it, so the engine that lacks the feature exercises the fallback. Where an engine can't run a test at all, skip it there with `test.skipIf(server.browser === …)`, a comment saying why, and a row here:

| Test | Skipped in | Why |
| --- | --- | --- |
| `tests/a11y/forced-colors.test.ts` | WebKit | It has no forced-colours mode. |
| `tests/media/AudioPlayer.test.ts`, all that load a clip | WebKit | Playwright's Linux build never loads the clip's metadata. |
| `tests/media/AudioPlayer.test.ts`, playback advances | Firefox, WebKit | The clock doesn't run without an audio device. |
| `tests/layout/NavigationMenu.test.ts`, Tab past the panel | Firefox | [Tab goes back to the panel's first link](https://github.com/thomasfosterau/components/issues/894). |

### Screenshots

CI photographs every story tagged `vrt` in four modes (light, dark, right to left, forced colours) and compares each with `packages/components/.storybook/screenshots/`. Tag a story when its look can break without failing another test: every component family has at least one. `parameters: { vrt: { press: 'Filters' } }` presses that button first, for a popup. Keep dates, random values and remote images out of a tagged story.

Only CI takes the screenshots, because fonts differ between machines. When its `screenshots` job fails:

1. Open the run's `screenshots` artifact, which holds the pictures as they are now.
2. If the change is a mistake, fix it. If it is intended, or the story is new, download them over the old ones with `gh run download <run-id> -n screenshots -D packages/components/.storybook/screenshots`, and commit.
3. Review the changed images in the pull request as you would the code.

`vp run --filter ./packages/components vrt` runs the comparison locally, where small differences in text are expected; don't commit screenshots it takes.

## Before pushing

CI runs `vp run ci` on Node `lts` and `vp run ci:node` (the suites and builds) on `latest`, and the browser suites in Firefox and WebKit; the dev container builds only when its inputs change. Run `vp run ci` and `uvx zizmor@1.33.1 --offline .github` (or the gates one by one: `vp check`, `vp run check`, `vp run -r test:unit`, `vp run -r build`, `vp run --filter ./packages/components storybook:build`, `pnpm audit --audit-level high`). Say in the PR body which gates you couldn't run and why.

## Dependencies

Dependabot ([dependabot.yml](../.github/dependabot.yml)) opens every update weekly, on Wednesday morning Melbourne time: the named runtime sets (`effect` and the like) each in one PR, and every other development dependency in the single `toolchain` group. Security updates skip the schedule and open as soon as an advisory lands, one PR each. Vite+ selects Node.js from `.node-version` (`lts/*`: Dependabot reads the file too, and fails on a bare `lts`) and pnpm from `packageManager`; pnpm's own switching is off (`runtimeOnFail` / `pmOnFail`), so one version of each is installed and used. `packageManager` also pins pnpm with the SHA-512 of its `pnpm` npm tarball, and Vite+ fails on a mismatch. From pnpm 12 the executable is in the `@pnpm/exe.*` platform package, which the pin does not cover: Vite+ checks that against the registry's `dist.integrity`. After changing the version, print the new pin with `vp pm view pnpm@<v> dist.integrity | cut -d- -f2 | base64 -d | od -An -v -tx1 | tr -d ' \n'` and write it as `pnpm@<v>+sha512.<hex>`.

## Changesets

Every change to a published package's behaviour, or to doc comments that reach its `.d.ts`, needs a changeset: `pnpm changeset`, committed with the change. Tooling, CI and docs-only changes need none. Never version or publish by hand: the Release workflow opens a "chore: version packages" PR and the owner merges it ([PUBLISHING.md](PUBLISHING.md)).

All packages version together: .changeset/config.json puts every @thomasfosterau/* package in one fixed group, so each release gives them all the same version. A package marked private is left out until it is made public, then joins at the group's version.
