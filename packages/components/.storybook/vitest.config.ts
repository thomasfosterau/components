import { fileURLToPath } from 'node:url';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';

import viteConfig from '../vite.config';

const chromium = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE'];
const configDir = fileURLToPath(new URL('.', import.meta.url));

const storybookProject = (theme: 'light' | 'dark') => ({
  extends: true as const,
  plugins: [storybookTest({ configDir, initialGlobals: { theme } })],
  test: {
    name: `storybook-${theme}`,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        launchOptions: chromium === undefined ? {} : { executablePath: chromium },
      }),
      instances: [{ browser: 'chromium' as const }],
      screenshotFailures: false,
    },
  },
});

export default defineConfig({
  ...viteConfig,
  test: {
    testTimeout: 30_000,
    projects: [storybookProject('light'), storybookProject('dark')],
  },
});
