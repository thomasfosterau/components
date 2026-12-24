/**
 * Vite config for `@thomasfosterau/components-code`: the browser unit suite
 * (the Svelte compiler + a real browser under Vitest browser mode) and the
 * `svelte-package` build that produces `dist/`.
 *
 * Modelled on packages/maplibre/vite.config.ts.
 */

import { svelte } from '@sveltejs/vite-plugin-svelte';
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
      // The published artifact.
      build: {
        command: 'svelte-package',
        dependsOn: ['sync'],
        cache: {
          output: ['dist/**'],
        },
      },
      // Type-checks `src/` (stories included) and `tests/`.
      check: {
        command: 'svelte-check --fail-on-warnings --tsconfig ./tsconfig.json',
        dependsOn: [
          { task: 'check', from: ['dependencies', 'devDependencies'] },
          { task: 'build', from: ['dependencies', 'devDependencies'] },
          'sync',
        ],
        cache: {
          input: cacheInputs,
          output: [],
        },
      },
      // Playwright reads `PLAYWRIGHT_BROWSERS_PATH` from the environment; the
      // root's `browser:install` installs the Chromium it expects.
      'test:unit': {
        command: 'vp test run tests',
        dependsOn: [
          'sync',
          { task: 'build', from: ['dependencies', 'devDependencies'] },
          '@thomasfosterau/monorepo#browser:install',
        ],
        cache: {
          env: [
            'VITEST_MAX_WORKERS',
            'NODE_OPTIONS',
            'TEST_BROWSER',
            'TEST_HEADED',
            'PLAYWRIGHT_BROWSERS_PATH',
            'PLAYWRIGHT_CHROMIUM_EXECUTABLE',
          ],
          untrackedEnv: ['DISPLAY', 'XAUTHORITY'],
          input: cacheInputs,
          output: [],
        },
      },
    },
  },

  plugins: [svelte()],

  // Pre-bundle every dependency the browser suite reaches: one Vite discovers
  // mid-run reloads the page.
  optimizeDeps: {
    include: [
      '@codemirror/autocomplete',
      '@codemirror/commands',
      '@codemirror/lang-css',
      '@codemirror/lang-json',
      '@codemirror/lang-markdown',
      '@codemirror/lang-sql',
      '@codemirror/lang-yaml',
      '@codemirror/language',
      '@codemirror/lint',
      '@codemirror/merge',
      '@codemirror/search',
      '@codemirror/state',
      '@codemirror/view',
      '@lezer/highlight',
      '@testing-library/jest-dom/vitest',
      'clsx',
      'svelte',
      'vitest-browser-svelte',
    ],
  },

  // Two projects, as in packages/components: `browser` runs every `*.test.ts`,
  // and `ssr` runs `*.ssr.test.ts` under Node, where the Svelte plugin compiles
  // components for the server.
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
        test: { name: 'ssr', include: ['tests/**/*.ssr.test.ts'], environment: 'node' },
      },
    ],
  },
});
