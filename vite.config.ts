/**
 * Workspace-wide format, lint and staged checks, and the aggregate `ci`,
 * `check` and `test:coverage` tasks. Each package's own vite.config.ts
 * builds and tests it.
 */

import { recommended as effectTsgoRecommended } from '@effect/tsgo/oxlint-presets';
import effect from '@enfect/oxlint';
import { defineConfig } from 'vite-plus';
import eslintPluginSvelte from 'eslint-plugin-svelte';

/** The files that use Effect; the Effect lint presets apply to these. Add a file when it starts using Effect. */
const effectFiles = [
  // packages/charts: Effect Schema parses the spec and emits its JSON Schema.
  // The core and the interpreters use Effect too, but behind plain types and in
  // per-datum loops, which the presets forbid, so they are not listed.
  'packages/charts/src/spec/parse.ts',
  'packages/charts/src/spec/internal/**',
  'packages/charts/tests/**/*.property.test.ts',
  // packages/import: the core, its `@effect/vitest` suite, and the UI's
  // `session.ts`, which runs the core. The UI components stay plain Svelte.
  'packages/import/src/*.ts',
  'packages/import/src/svelte/*.ts',
  'packages/import/tests/*.ts',
  // packages/sheet: the `/xlsx` entry, which adapts effect-document.
  'packages/sheet/src/lib/xlsx.ts',
  // packages/components: the `/entity-form` entry and its story / fixtures.
  'packages/components/src/lib/forms/entity-form.ts',
  'packages/components/src/lib/forms/EntityForm.svelte',
  'packages/components/src/stories/forms/entity-form-demo.ts',
  'packages/components/src/stories/forms/EntityForm.stories.svelte',
  'packages/components/tests/forms/fixtures/entity-form-definitions.ts',
  // packages/components: the GeoJSON decoding of `/maps`.
  'packages/components/src/lib/maps/geojson-outlines.ts',
  // packages/components: the `/toaster-service` entry and its test.
  'packages/components/src/lib/feedback/toaster-service.ts',
  'packages/components/tests/feedback/toaster-service.test.ts',
  // packages/components: the `/dates` entry's conversion edge and its tests.
  'packages/components/src/lib/fields/date-value.ts',
  'packages/components/tests/fields/date-value.test.ts',
  'packages/components/tests/fields/DateKinds.test.ts',
  'packages/components/tests/**/*.property.test.ts',
];

// eslint-plugin-svelte's `recommended` rules. oxlint lints only the `<script>`
// blocks, so its template rules never fire.
const svelteRecommended = Object.assign(
  {},
  ...eslintPluginSvelte.configs.recommended.flatMap((config) =>
    config.name === 'svelte:recommended:rules' ? [config.rules] : [],
  ),
);

export default defineConfig({
  // oxfmt can't format `.svelte`, so those are only linted. Lint runs without
  // `--fix` so a commit never differs from the tree the gates checked.
  staged: {
    '*.{js,ts,css,json,md}': [
      'vp check --fix --no-lint',
      'vp check --no-fmt --no-error-on-unmatched-pattern',
    ],
    '*.svelte': 'vp lint --no-error-on-unmatched-pattern',
  },

  run: {
    tasks: {
      // What ci.yml runs. `sync` first: the type-aware lint and svelte-check
      // read it. The browser suites install Chromium through `browser:install`.
      ci: {
        command:
          'vp run -r sync && vp check && vp run fallow:ci && vp run check && vp run -r test:unit && vp run -r build && vp run bundle:budgets && vp run -r publint && vp run --filter ./packages/components storybook:build && vp run --filter ./packages/components storybook:test && pnpm audit --audit-level high',
        cache: false,
      },
      // The `latest` CI leg: only what runs on Node, so the Node-independent
      // gates run once (create's docs/testing.md).
      'ci:node': {
        command: 'vp run -r sync && vp run -r test:unit && vp run -r build',
        cache: false,
      },
      // The engine `TEST_BROWSER` names (Chromium by default), at the build the
      // pinned `playwright` expects, for the browser suites, which depend on
      // this task; a no-op when it is already installed. Skipped when
      // `PLAYWRIGHT_CHROMIUM_EXECUTABLE` names a preinstalled Chromium (an agent
      // session's /opt/pw-browsers/chromium), and the system libraries too only
      // where `PLAYWRIGHT_INSTALL_DEPS` is set (the devcontainer, and CI's
      // Firefox and WebKit jobs).
      'browser:install': {
        command:
          'bash -c \'[ "${TEST_BROWSER:-chromium}" = chromium ] && [ -n "${PLAYWRIGHT_CHROMIUM_EXECUTABLE:-}" ] || playwright install ${PLAYWRIGHT_INSTALL_DEPS:+--with-deps} "${TEST_BROWSER:-chromium}"\'',
        cache: false,
      },
      // Fallow in CI, without the coverage map: cycles, the `.fallowrc.json`
      // boundaries and the `fallow-rules.json` policies over the whole tree,
      // then the dead code the change introduces against `FALLOW_AUDIT_BASE`
      // (ci.yml sets it; `origin/trunk` locally).
      'fallow:ci': {
        command: [
          'vp exec fallow architecture --quiet',
          'bash -c \'vp exec fallow audit --only-analyses dead-code,architecture --base "${FALLOW_AUDIT_BASE:-origin/trunk}" --quiet\'',
        ],
        cache: false,
      },
      // Each public entry compiled as a consumer would, against
      // bundle-budgets.json: fails when an entry outgrows its budget or reaches
      // a forbidden import. `-- --write` resets the budgets to today's sizes
      // plus 10%.
      'bundle:budgets': {
        command: 'node scripts/measure-entries.ts',
        dependsOn: [{ from: 'dependencies', task: 'build' }],
        cache: false,
      },
      // Fallow's change-set audit, run by the pre-commit hook; it reads the coverage map.
      'fallow:audit': {
        command: 'vp exec fallow audit --base origin/trunk --quiet',
        dependsOn: ['test:coverage'],
        cache: false,
      },
      // alchemy.run.ts, the repository's GitHub settings. Owner-run: it needs
      // an admin GitHub token and the state store's Cloudflare credentials.
      'github:plan': { command: 'alchemy plan alchemy.run.ts --stage github', cache: false },
      'github:deploy': { command: 'alchemy deploy alchemy.run.ts --stage github', cache: false },
      // Every package's `check`, reached through the root's workspace dependencies.
      check: {
        command: "echo 'check: all type gates green'",
        dependsOn: [{ from: 'dependencies', task: 'check' }],
        cache: false,
      },
      // The default mode builds and publishes locally, then tags. Actions uses
      // `RELEASE_MODE=publish` with a verified Changesets pack directory: the
      // read-only build job already built and packed the release, and this mode
      // never creates tags. `RELEASE_MODE=tag` only runs `changeset git-tag`,
      // whose output lets the separate contents:write job push tags and create
      // GitHub releases. Both Actions modes omit the build dependency; the
      // default retains it. Unknown modes fail closed. Uncached so OIDC
      // variables reach pnpm.
      release: {
        command: [
          'case "${RELEASE_MODE:-}" in tag) changeset git-tag ;; publish) test -n "${RELEASE_PACK_DIR:-}" && changeset publish --from-pack-dir "$RELEASE_PACK_DIR" --no-git-tag ;; "") vp pm publish -r --access public --no-git-checks -- --ignore-scripts && changeset git-tag ;; *) echo "Unknown RELEASE_MODE: ${RELEASE_MODE}" >&2; exit 2 ;; esac',
        ],
        dependsOn: process.env.RELEASE_MODE ? [] : [{ from: 'dependencies', task: 'build' }],
        cache: false,
      },
      // What `release` would publish, without publishing or tagging.
      'release:dry-run': {
        command: [
          'vp run -r publint',
          'vp pm publish -r --access public --dry-run --no-git-checks -- --ignore-scripts',
        ],
        dependsOn: [{ from: 'dependencies', task: 'build' }],
        cache: false,
      },
      // Every suite in one run with one Istanbul map, which `fallow audit`
      // reads. Not a CI gate. The Svelte suites need `sync`, and mapbox's
      // imports packages/components' `dist/`. `--maxWorkers=1` runs one file
      // at a time: the browser projects in parallel exhaust Chromium's memory.
      'test:coverage': {
        command: 'vp test run --coverage --maxWorkers=1',
        dependsOn: [
          'browser:install',
          '@thomasfosterau/components#sync',
          '@thomasfosterau/components#build',
          '@thomasfosterau/components-mapbox#sync',
          '@thomasfosterau/components-maplibre#sync',
          '@thomasfosterau/components-code#sync',
          '@thomasfosterau/components-pdf#sync',
          '@thomasfosterau/components-sheet#sync',
        ],
        cache: false,
      },
    },
  },

  lint: {
    ignorePatterns: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.svelte-kit/**',
      '**/storybook-static/**',
      '**/coverage/**',
      'packages/charts/schema/**',
      // Vendored (Nayuki's qrcodegen): kept as close to upstream as the build allows.
      'packages/components/src/lib/media/qr/qrcodegen.ts',
    ],
    options: {
      typeAware: true,
      // tsrs can't read `.svelte`, so it reports false errors on every
      // `.svelte` import; svelte-check and `tsc` are the type gate.
      typeCheck: false,
      // A warning fails `vp check`, so a new one can't pass unseen.
      denyWarnings: true,
    },
    // `@enfect/oxlint` enables nothing globally; see `effectFiles` below.
    plugins: ['typescript', 'unicorn', 'oxc', 'import', 'promise', 'vitest', 'jsdoc'],
    categories: { correctness: 'error', suspicious: 'error', perf: 'error' },
    jsPlugins: [
      { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
      { name: 'svelte', specifier: 'eslint-plugin-svelte' },
      ...effect.configs.recommended.jsPlugins,
    ],
    rules: {
      'vite-plus/prefer-vite-plus-imports': 'error',
      'jsdoc/check-tag-names': ['error', { definedTags: ['defaultValue', 'module'] }],
      // Vitest's `expect(value, message)` takes the failure message second.
      'vitest/valid-expect': ['error', { maxArgs: 2 }],
      // `_tag` is the discriminant `@thomasfosterau/effect-forms-svelte`'s
      // results carry; the components read it, they don't name it.
      'no-underscore-dangle': ['error', { allow: ['_tag'] }],
      // Imported for their side effect: stylesheets (Storybook's preview, the
      // layout fixtures that load the theme) and the jest-dom matcher
      // registration in each browser suite's tests/setup.ts.
      'import/no-unassigned-import': [
        'error',
        { allow: ['**/*.css', '@testing-library/jest-dom/vitest'] },
      ],
      // It can't see that an exhaustive `switch` over a union returns on every path;
      // `noImplicitReturns` (tsconfig.base.json) can, and the rule below catches a missed case.
      'typescript/consistent-return': 'off',
      'typescript/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: false },
      ],
      // `Snippet<[]>` is the house spelling for a snippet with no arguments.
      'typescript/no-unnecessary-type-arguments': 'off',
      ...svelteRecommended,
    },
    overrides: [
      // UI tests await each step in turn; the map engine doubles are empty classes.
      {
        files: ['packages/*/tests/**'],
        rules: {
          'no-await-in-loop': 'off',
          'typescript/no-extraneous-class': 'off',
        },
      },
      // jest-dom's matcher types return `void`, shadowing the `Promise` that
      // browser mode's retrying `expect.element` returns; the `await` is needed.
      {
        files: [
          'packages/components/tests/**',
          'packages/mapbox/tests/**',
          'packages/maplibre/tests/**',
          'packages/code/tests/**',
          'packages/pdf/tests/**',
          'packages/sheet/tests/**',
        ],
        rules: { 'typescript/await-thenable': 'off' },
      },
      // `'<' + '/script>'` is split on purpose, so neither the Svelte compiler
      // nor an HTML parser reading the file sees the end of its own `<script>`.
      {
        files: ['**/seo/JsonLd.svelte', '**/seo/JsonLd.stories.svelte'],
        rules: { 'no-useless-concat': 'off' },
      },
      // At most three modifiers: `includes` beats hashing a `Set` per keystroke.
      {
        files: ['packages/components/src/lib/hotkeys/match.ts'],
        rules: { 'unicorn/prefer-set-has': 'off' },
      },
      // Shipped code can't import what SvelteKit only resolves inside an app.
      {
        files: ['packages/*/src/lib/**'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              // Bare names only; fallow-rules.json bans the subpaths.
              paths: [
                {
                  name: '@thomasfosterau/components',
                  message:
                    'Import a family by relative path inside packages/components; packages/mapbox and packages/maplibre reach the core only through its published /canvas and /maps entries.',
                },
                {
                  name: '@thomasfosterau/charts',
                  message: 'The Svelte packages are independent of @thomasfosterau/charts.',
                },
              ],
              patterns: [
                {
                  group: ['$app/**', '$env/**', '$service-worker'],
                  message:
                    'SvelteKit resolves this only inside an app; take it as a prop or from getComponentsContext() instead.',
                },
              ],
            },
          ],
        },
      },
      // The Effect presets, for `effectFiles` only.
      {
        files: effectFiles,
        plugins: effectTsgoRecommended.plugins,
        rules: {
          ...effectTsgoRecommended.rules,
          ...effect.configs.recommended.rules,
          // Pinned so a preset change can't drop them.
          'effect/prefer-namespace-imports': 'error',
          'effect/prefer-option-over-null': 'error',
          'effect/no-conditional-empty-object-spread': 'error',
        },
      },
      // Svelte props stay `T | undefined` (an `Option` prop would make every
      // caller import `effect`), as does the form library's input record.
      {
        files: ['packages/components/src/lib/forms/EntityForm.svelte'],
        rules: {
          'effect/prefer-option-over-null': 'off',
        },
      },
      // `date-value.ts` is the date components' edge: its types are their
      // props (`T | undefined`), and turning a caller's `Date` into a
      // `DateValue` and back is its job. The tests build those `Date`s.
      {
        files: [
          'packages/components/src/lib/fields/date-value.ts',
          'packages/components/tests/fields/date-value.test.ts',
          'packages/components/tests/fields/DateKinds.test.ts',
        ],
        rules: {
          'effect/prefer-option-over-null': 'off',
          'effect/use-clock-service': 'off',
        },
      },
      // A module augmentation of `effect/Schema` must restate its names.
      {
        files: ['packages/import/src/annotations.ts'],
        rules: { 'no-shadow': 'off' },
      },
      // `@effect/vitest` marks `it` and `layer` unstable.
      {
        files: [
          'packages/import/tests/*.ts',
          'packages/components/tests/feedback/toaster-service.test.ts',
          'packages/charts/tests/**/*.property.test.ts',
          'packages/components/tests/**/*.property.test.ts',
        ],
        plugins: effectTsgoRecommended.plugins,
        rules: { 'effecttsgo/unstable-api-usage': 'off' },
      },
      // `SourceCell` is a plain per-cell value: an `Option` per cell of a whole
      // workbook would allocate a wrapper each and force adapters onto `effect`.
      {
        files: ['packages/import/src/table.ts'],
        rules: { 'effect/prefer-option-over-null': 'off' },
      },
      // `session.ts` and `choices.ts` are where the UI meets the engine: their
      // types are the components' props (so `T | undefined`), and running each
      // Effect as a promise is `session.ts`'s job.
      {
        files: [
          'packages/import/src/svelte/session.ts',
          'packages/import/src/svelte/choices.ts',
          'packages/import/src/svelte/presets.ts',
        ],
        rules: {
          'effect/prefer-option-over-null': 'off',
          'effect/effect-run-in-body': 'off',
        },
      },
      // `/xlsx` hides effect-document behind plain options and promises.
      {
        files: ['packages/sheet/src/lib/xlsx.ts'],
        rules: {
          'effect/prefer-option-over-null': 'off',
          'effect/effect-run-in-body': 'off',
        },
      },
      // `parseSpec` / `validateSpec` / `encodeSpec` are the JSON parse boundary,
      // and no Effect type may reach the published signatures.
      {
        files: ['packages/charts/src/spec/parse.ts'],
        rules: {
          'effect/no-unknown-parameters': 'off',
          'effect/no-unknown-returns': 'off',
          // `SpecValidationError`'s constructor narrows `message` to required.
          'no-useless-constructor': 'off',
        },
      },
      {
        files: ['packages/charts/tests/spec/parse.property.test.ts'],
        rules: { 'effect/avoid-direct-json': 'off' },
      },
    ],
  },

  // The `test:coverage` run: each package's config is one project, plus
  // packages/import's browser suite for `./svelte`.
  test: {
    projects: ['packages/*/vite.config.ts', 'packages/import/vite.svelte.config.ts'],
    coverage: {
      provider: 'istanbul',
      reporter: ['text-summary', 'json-summary', 'json'],
      reportsDirectory: './coverage',
      include: [
        'packages/*/src/lib/**/*.{ts,svelte}',
        'packages/charts/src/**/*.{ts,svelte}',
        'packages/import/src/**/*.{ts,svelte}',
      ],
      exclude: ['**/*.d.ts'],
    },
  },

  // The schema is generated (a test compares it); CHANGELOG.md is written by
  // the release bot, where no format step runs.
  fmt: {
    ignorePatterns: [
      '**/CHANGELOG.md',
      '**/dist/**',
      '**/.svelte-kit/**',
      '**/storybook-static/**',
      'packages/charts/schema/**',
      'packages/components/src/lib/media/qr/qrcodegen.ts',
    ],
    singleQuote: true,
    semi: true,
    sortTailwindcss: {},
    overrides: [
      {
        files: ['**/*.md'],
        options: {
          proseWrap: 'never',
        },
      },
    ],
  },
});
