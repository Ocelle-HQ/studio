# Contract: the story flow's suite `studio-rules`

`tooling/speckit/bin/story-test.sh` and `story-suites.mjs` get a suite of their own for this package. Exit codes stay as they are: 0 passed, 1
an assertion failed, 2 no evidence.

| Item | Value |
|---|---|
| Files | every tracked `packages/studio-rules/**/*.test.mjs`; the suite `node` leaves them out |
| Run | as in `node`: each file on its own, with the hook for missing packages |
| Selected by | `packages/studio-rules/**`, `vendor/ocelle/**`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.nvmrc` |
| Not selected by | the other shared inputs: root `package.json`, `.npmrc`, `contracts/`, `tooling/speckit/`, `.specify/`, Cargo files |
| Browser | the runner clears the Playwright variables (specs/032) and gives this suite its browser cache, `STORY_BROWSER_CACHE`, as `PLAYWRIGHT_BROWSERS_PATH` |
| No browser | the tests fail and say why; they are not skipped |
| Hand run without the package | left out and named, as for the other suites |
| Missing relative module on base (FR-018 of specs/014) | the same rule as for `node` |

**Effect on other missions.** A phase that changes the lockfile, the workspace file, the base TypeScript settings, the
Node version or the vendored library runs this suite and needs a Chromium. No other phase does.

**The exception.** An import that fails is not counted if all of these hold:

1. the runner started the file for the suite `studio-rules`;
2. the package is `bufferutil` or `fsevents`;
3. the importing file, by its real path, is in `node_modules/playwright-core/lib/` or `node_modules/vite/dist/node/`.

Both are optional helpers that the two tools try and do without. The rule R1-02 of specs/014 is unchanged for every
other suite, package and importer.

**Tests** (in the suite `node`, with made-up packages, so without a browser)

| Case | Exit |
|---|---|
| `studio-rules`, the import comes from either bundle, an assertion fails | 1 |
| the same, the test passes | 0 |
| `studio-rules`, another missing package from either bundle, an assertion fails | 2 |
| `studio-rules`, `bufferutil` from another package in `node_modules`, an assertion fails | 2 |
| `studio-rules`, `bufferutil` imported by a test or a source file of the package, also if it is caught | 2 |
| `node`, the import comes from either bundle, an assertion fails | 2 |
| the variable for the hook is set by the caller | no effect; the runner clears it |

`story-test-fixtures.test.mjs` (`test:story-flow`, run by hand and by the flow, not by CI) does the first case with the
real Vite.
