// The gate self-test fixture of spec 032 (tooling/speckit/test/story-test-fixtures.test.mjs, T024): laid out as gates/
// in a fixture checkout, it has the shape of the repository's gates/vitest.config.ts (the root one level up, a Node
// environment, every gates/*.selftest.ts), so the node suite's `gates` tool runs it as it runs the real gate self-tests.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    environment: 'node',
    include: ['gates/*.selftest.ts'],
  },
});
