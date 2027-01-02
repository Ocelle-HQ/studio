// The mission-shell-like real-browser fixture of spec 032 (tooling/speckit/test/story-browser-real.test.mjs, T023;
// plan D10, fork PLAN-FRESH-2-002 a): laid out as packages/mission-shell in a fixture checkout, with its own config,
// not a copy of mission-shell's. Its `unit` project uses the workspace's Playwright provider and leaves out the svelte
// plugin, and its tests mount no .svelte component (plain DOM and TypeScript), so the svelte 5.57.1 vs 5.60.2 mismatch
// of #203 does not reach it. The two projects split the tests as mission-shell's do: `unit` every test/**/*.test.ts
// outside test/logic/, `logic` the test/logic/ files in Node.
import { configDefaults, defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['test/**/*.test.ts'],
          exclude: [...configDefaults.exclude, 'test/logic/**'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'logic',
          include: ['test/logic/**/*.test.ts'],
          environment: 'node',
          browser: { enabled: false },
        },
      },
    ],
  },
});
