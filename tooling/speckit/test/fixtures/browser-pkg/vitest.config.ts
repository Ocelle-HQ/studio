// The real-browser fixture of spec 032 (tooling/speckit/test/story-browser-real.test.mjs): a minimal browser-mode
// package laid out as packages/mission-ui, with the workspace's vitest and Playwright provider and no Lit. Its two
// projects mirror packages/mission-ui/vitest.config.ts: `unit` is every test file except the timing tests, `perf`
// only the *.perf.test.ts files, one file at a time.
import { configDefaults, defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

export default defineConfig({
  test: {
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['test/**/*.test.ts'],
          exclude: [...configDefaults.exclude, '**/*.perf.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'perf',
          include: ['test/**/*.perf.test.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
});
