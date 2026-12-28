/**
 * Vite config for the published library: the component unit suite (the Svelte
 * compiler + a real browser under Vitest browser mode), the `svelte-package`
 * build that produces `dist/`, and the Storybook tasks.
 */

import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite-plus';
import { browserSuite } from '../../scripts/browser-suite.ts';

/**
 * Input fingerprint for this package's cached tasks: everything the task can
 * read, minus `node_modules`, plus the lockfile — so a dependency bump busts
 * the cache and a `touch` does not.
 */
const cacheInputs = [
  { auto: true },
  '!node_modules/**',
  { pattern: '!node_modules/**', base: 'workspace' as const },
  { pattern: 'pnpm-lock.yaml', base: 'workspace' as const },
];

/**
 * What Storybook reads from the other packages, for every task that starts it:
 * a `dist/` its stories import, or the tsconfig `svelte-kit sync` generates.
 * A new package with stories goes here.
 */
const storybookNeeds = [
  'sync',
  'build',
  '@thomasfosterau/charts#build',
  '@thomasfosterau/components-mapbox#sync',
  '@thomasfosterau/components-maplibre#sync',
  '@thomasfosterau/components-code#sync',
  '@thomasfosterau/components-pdf#sync',
  '@thomasfosterau/components-sheet#sync',
  '@thomasfosterau/components-import#build',
];

export default defineConfig({
  run: {
    tasks: {
      // The packed tarball's manifest (`exports`, `files`, conditions), as
      // publint reads it; strict, so its warnings fail.
      publint: {
        command: 'publint --pack pnpm --strict',
        dependsOn: ['build'],
        cache: false,
      },
      // `svelte-kit sync` generates this package's ambient types. Both
      // `svelte-package` and `svelte-check` need it to have run.
      sync: { command: 'svelte-kit sync', cache: false },
      // The published artifact; consumers resolve `exports` to `dist/`.
      build: {
        command: 'svelte-package',
        dependsOn: ['sync'],
        cache: {
          output: ['dist/**'],
        },
      },
      // `src/` (stories included), `tests/` and `.storybook/`.
      check: {
        command: 'svelte-check --fail-on-warnings --tsconfig ./tsconfig.json',
        dependsOn: [{ task: 'check', from: 'dependencies' }, 'sync'],
        cache: {
          input: cacheInputs,
          output: [],
        },
      },
      // Playwright reads `PLAYWRIGHT_BROWSERS_PATH` from the environment; the
      // root's `browser:install` installs the Chromium it expects.
      'test:unit': {
        command: 'vp test run tests',
        dependsOn: ['sync', '@thomasfosterau/monorepo#browser:install'],
        cache: {
          env: [
            'VITEST_MAX_WORKERS',
            'NODE_OPTIONS',
            'TEST_BROWSER',
            'PLAYWRIGHT_BROWSERS_PATH',
            'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
          ],
          input: cacheInputs,
          output: [],
        },
      },
      storybook: {
        command: 'storybook dev -p 6006 --no-open',
        dependsOn: storybookNeeds,
        cache: false,
      },
      'storybook:build': {
        command: 'storybook build',
        dependsOn: storybookNeeds,
        cache: {
          output: ['storybook-static/**'],
        },
      },
      'storybook:test': {
        command: [
          'vp test run --config .storybook/vitest.config.ts --project=storybook-light --maxWorkers=1',
          'vp test run --config .storybook/vitest.config.ts --project=storybook-dark --maxWorkers=1',
        ],
        dependsOn: [...storybookNeeds, '@thomasfosterau/monorepo#browser:install'],
        cache: {
          env: [
            'VITEST_MAX_WORKERS',
            'NODE_OPTIONS',
            'PLAYWRIGHT_BROWSERS_PATH',
            'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
          ],
          input: cacheInputs,
          output: [],
        },
      },
      // Compares the stories tagged `vrt` with the screenshots CI took of them.
      vrt: {
        command: 'vp test run --config .storybook/vrt.config.ts',
        dependsOn: [...storybookNeeds, '@thomasfosterau/monorepo#browser:install'],
        cache: false,
      },
    },
  },

  // `tailwindcss()` is here for Storybook only (`.storybook/preview.css`
  // imports the Tailwind + daisyUI stack a consumer runs); the unit suite and
  // `svelte-package` never emit CSS through it.
  plugins: [svelte(), tailwindcss()],

  // Pre-bundle every dependency the browser suite reaches (all of
  // `dependencies`, `peerDependencies` and test-only imports): one Vite
  // discovers mid-run makes it reload the page and fail the tests in flight.
  optimizeDeps: {
    include: [
      '@internationalized/date',
      '@lucide/svelte',
      '@testing-library/jest-dom/vitest',
      '@thomasfosterau/effect-forms-svelte',
      '@thomasfosterau/effect-forms-svelte/EntityForm',
      '@thomasfosterau/effect-forms-svelte/FormStore',
      'effect/Array',
      'effect/Schema',
      'bits-ui',
      'clsx',
      'svelte',
      'vitest-browser-svelte',
    ],
    // Pre-bundling keeps one copy per name, but the stories of packages/import
    // and packages/sheet need different versions of it.
    exclude: ['@thomasfosterau/effect-document'],
  },

  // Two projects. `browser` is the suite (every `*.test.ts`); `ssr` runs the
  // `*.ssr.test.ts` files under Node. Browser mode compiles `.svelte` files
  // for the client, so `svelte/server`'s `render` cannot mount them there
  // (it fails inside `assign_nodes`); under Node the Svelte plugin compiles
  // them for the server, which is what a render-to-string test needs.
  test: {
    testTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/**/*.ssr.test.ts', '**/node_modules/**'],
          // Registers the jest-dom matchers.
          setupFiles: ['./tests/setup.ts'],
          browser: browserSuite,
        },
      },
      {
        extends: true,
        test: {
          name: 'ssr',
          include: ['tests/**/*.ssr.test.ts'],
          environment: 'node',
          // Its `*.svelte.ts` runes need the Svelte plugin. The plugin finds such
          // packages from the root it runs in, so a run from the repository root
          // leaves this one to Node, uncompiled.
          server: {
            deps: {
              inline: [
                '@thomasfosterau/effect-forms-svelte',
                '@thomasfosterau/effect-forms-svelte/EntityForm',
                '@thomasfosterau/effect-forms-svelte/FormStore',
              ],
            },
          },
        },
      },
    ],
  },
});
