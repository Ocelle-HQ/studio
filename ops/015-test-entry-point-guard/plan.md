# Plan: Directory test entry points must import every test file

**Op**: [op.md](op.md) | **Spec**: [spec.md](spec.md) | **Class**: bounded-op | **Semver**: none |
**Areas**: security, ci-perf

## Summary

Add a guard test, `scripts/hygiene/entry-points.test.mjs`, that reads the directory arguments of `test:scripts`
from `package.json` and, for each directory, compares its `*.test.mjs` files with the imports in its `index.js`.
Commit it alone (red: it names the two orphaned hygiene files and itself). Then add the three imports to
`scripts/hygiene/index.js` (green). Mechanism (a), directory list (a), no top-level check: see op.md, "Op-setup
questions".

## Files to change

| Path | Change |
|---|---|
| `scripts/hygiene/entry-points.test.mjs` | New (red commit): the guard and the tests of its parser. |
| `scripts/hygiene/index.js` | Green commit: add `void import('./operator-id.test.mjs');`, `void import('./gitattributes.test.mjs');` and `void import('./entry-points.test.mjs');`, and extend the header comment by one sentence: every `*.test.mjs` here must be imported, which `entry-points.test.mjs` checks. |
| `ops/015-test-entry-point-guard/evidence/test-scripts.md` | New: the green-commit runs and test counts (redacted). |

Not changed: `package.json`, `.github/workflows/ci.yml`, `scripts/gate-proof/index.js`, `scripts/vendor/index.js`,
`scripts/hygiene/rules.mjs`, `scripts/check-hygiene.mjs`, any other test file. Phase evidence the story scripts write
under `ops/015-test-entry-point-guard/reviews/phase-1/` is added by those scripts.

## Approach

### Where the guard lives

In `scripts/hygiene/`, imported by `scripts/hygiene/index.js`. So it runs in `test:scripts` and in the hygiene CI job,
needs no `package.json` change, and is itself covered by the rule it enforces: until it is wired in, it reports
itself. That is why the red failure names three files, not the two the triage record expected. The red commit holds
only this `*.test.mjs` file, which the story config counts as a test path, so the commit is tests-only.

### The guard (`scripts/hygiene/entry-points.test.mjs`)

Style as the neighbouring tests: `node:test`, `node:assert/strict`, `ROOT` from `import.meta.url`, no dependency
beyond Node built-ins. A header comment names op 015 and #97. Three pure functions, defined in the test file (no new
module, no export used elsewhere):

1. `entryPointDirs(testScript, isDirectory)`: split the `test:scripts` string on whitespace; require that it starts
   with `node --test`; drop tokens that start with `-`; keep the tokens for which `isDirectory(token)` is true, with a
   trailing `/` removed. Returns repository-relative paths in command order.
2. `importsOf(indexSource)`: remove `/* ... */` comments (non-greedy, across lines), then for each line remove a `//`
   comment that starts the line after optional whitespace (skip that line). Each remaining line that contains
   `import(` must match
   `^\s*(?:void\s+)?import\(\s*(['"])\.\/([^'"\/]+)\1\s*\)\s*;?\s*$`; a match yields the name, a non-match is an
   unrecognised line (so is an import followed by a trailing comment). Returns `{ names, unrecognised }`.
3. `entryPointGaps({ indexSource, testFiles, existingFiles })`: `indexSource` is `null` when there is no `index.js`.
   Returns `{ noIndex, noTests, missing, dead, unrecognised }`: `missing` = test files not in `names`; `dead` = names
   not in `existingFiles`; all sorted.

Tests in the file:

- *Repository test* (the red one): read `package.json`, derive the directories with `isDirectory` from `statSync`
  under `ROOT`. Assert the list is non-empty and contains this file's own directory (`scripts/hygiene`, computed from
  `import.meta.url`, not written as a literal). For each directory, read `index.js` (or `null`) and the directory
  listing (`readdirSync`, files only, `*.test.mjs` for `testFiles`), and collect every gap. One `assert.deepEqual` of
  the collected gaps against an empty list, with a message that lists each gap as `<kind>: <dir>/<file>` (for
  example `missing: scripts/hygiene/operator-id.test.mjs`), so the failure names every file at once.
- *Parser and gap tests* on in-memory strings and arrays, no file system: the bare and `void` forms; `;` present and
  absent; single and double quotes; an import in a `//` comment and one in a `/* */` block (both counted as not
  imported); a dead import; an unrecognised form (`await import('./x.test.mjs')` and `import(path)` are flagged; a
  `require('./x.test.mjs')` line has no `import(`, so it is not flagged, and the file it names counts as missing); `noIndex` and `noTests`;
  `entryPointDirs` on a command with only file arguments (empty list) and on one with a trailing `/`.

The paths in fixtures are repository-relative or bare file names; no temporary directory is needed.

### The fix

Append the three `void import(...)` lines to `scripts/hygiene/index.js` after the existing five, and the one
sentence to its header comment. Nothing else.

## Test approach (red first)

1. **Red (T001, T002).** Commit `scripts/hygiene/entry-points.test.mjs` alone:
   `test(op-015): guard that directory test entry points import every test file`, signed off. Run
   `.specify/extensions/story/scripts/red.sh 1 phase`; expected `tests_only: true`, `red: true`, `recorded: true`.
   In `red-phase.log`, the guard's repository test must fail with exactly the three `missing:` lines for
   `scripts/hygiene/operator-id.test.mjs`, `scripts/hygiene/gitattributes.test.mjs` and
   `scripts/hygiene/entry-points.test.mjs`, and its parser tests must pass. `story-test.sh` runs each tracked
   `*.test.mjs` file on its own, so it sees the guard although no entry point imports it yet. Two hygiene tests are
   known to fail in tdd-check worktrees on an unchanged base (#63, out of scope); the red evidence is the guard's
   failure, which the log must show, not the exit code alone. Also run
   `node --test scripts/hygiene/entry-points.test.mjs` directly on the red commit and keep its output for the
   evidence file.
2. **Green (T003).** Commit the `index.js` change: `fix(op-015): run every hygiene test file in test:scripts`.
3. **Evidence (T004).** On the green commit, run and record (redacted, with the commit SHA):
   - `node --test scripts/hygiene/entry-points.test.mjs` (passes);
   - `node --test scripts/hygiene scripts/gate-proof scripts/vendor` and
     `node --test scripts/hygiene/*.test.mjs scripts/gate-proof/*.test.mjs scripts/vendor/*.test.mjs`: the `# tests`
     counts must be equal (spec acceptance 4);
   - `pnpm test:scripts` three times, each with its `# tests`, `# pass` and `# fail` lines, and a grep of the output
     showing at least one test name from each of `operator-id.test.mjs`, `gitattributes.test.mjs` and
     `entry-points.test.mjs`;
   - `pnpm hygiene` and `pnpm test:terminology`.
   If a `pnpm test:scripts` run fails, record it as a failure, rerun it once alone, and report it to the orchestrator
   with the failing test names for the ci-perf lens (triage 015, risk "Wired-in tests may be flaky in CI"). Do not
   change timeouts, concurrency or other tests in this op.

## Constitution Check

| Principle | Check |
|---|---|
| I to VI | Not touched: no app, host, contract, UI, design-system or naming change. |
| VII. Public-repository hygiene | Fixtures are in-memory strings with relative names; evidence is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`; `pnpm hygiene` passes on the green commit. |
| VIII. Test-first, evidence-based acceptance | Red commit is the guard alone and fails for the named reason; green follows; counts and runs recorded on a named commit. Restores "a check that did not run is reported as not run". |
| IX. Independent review | Phase review by reviewer-renata, lenses security and ci-perf; the operator decides at the gates. |
| X. Signed-off, conventional commits | `test(op-015): ...`, `fix(op-015): ...`, `docs(op-015): ...`, each with `-s`. No CI check skipped. |
| Quality gates | No gate removed or weakened; the hygiene job now runs more tests, not fewer. |

No new public surface and no open design decision: the op stays an op.
