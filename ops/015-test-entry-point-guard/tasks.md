# Tasks: Directory test entry points must import every test file

**Input**: [op.md](op.md), [spec.md](spec.md), [plan.md](plan.md)

**Tests**: required. Class `bounded-op`. The red test is a Node test file (`*.test.mjs`), so the red commit is
tests-only and no `tdd-exempt.md` is needed.

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

## Phase 1: Directory test entry points must import every test file

**Goal**: every `*.test.mjs` in a directory entry point of `test:scripts` runs in `pnpm test:scripts`, and a guard
fails when one does not (US1, FR-001 to FR-006).

**Independent test**: `node --test scripts/hygiene/entry-points.test.mjs` passes on the green commit, and the
directory and file-by-file test counts are equal (plan.md, "Test approach", step 3).

### Tests (red) for User Story 1

- [X] T001 [US1] Write the guard `scripts/hygiene/entry-points.test.mjs` as plan.md "The guard" describes: the pure
  functions `entryPointDirs`, `importsOf` and `entryPointGaps`; the repository test over the directories derived from
  `test:scripts` (non-empty, contains the guard's own directory, every gap listed as `<kind>: <dir>/<file>`); and the
  parser and gap tests on in-memory fixtures for spec scenarios 3 to 6 and the edge cases. Do not change
  `scripts/hygiene/index.js` or any other file.
  Prerequisites: none.
  Adds: `scripts/hygiene/entry-points.test.mjs`.
- [X] T002 [US1] Commit T001 alone (`test(op-015): guard that directory test entry points import every test file`,
  signed off). Run `.specify/extensions/story/scripts/red.sh 1 phase`. Expected: `tests_only: true`, `red: true`,
  `recorded: true`, and `red-phase.log` showing the guard's repository test failing with exactly
  `missing: scripts/hygiene/operator-id.test.mjs`, `missing: scripts/hygiene/gitattributes.test.mjs` and
  `missing: scripts/hygiene/entry-points.test.mjs`, and its parser tests passing. If the log does not show that
  failure, fix the test, amend this red commit and run `red.sh` again. Keep the redacted output of
  `node --test scripts/hygiene/entry-points.test.mjs` on this commit for T004.
  Prerequisites: T001.
  Adds (written by `red.sh`): `ops/015-test-entry-point-guard/reviews/phase-1/red-phase.log`,
  `ops/015-test-entry-point-guard/reviews/phase-1/red-commits`.

### Implementation for User Story 1

- [X] T003 [US1] In `scripts/hygiene/index.js`, append `void import('./operator-id.test.mjs');`,
  `void import('./gitattributes.test.mjs');` and `void import('./entry-points.test.mjs');` after the existing five
  imports, and add one sentence to the header comment: every `*.test.mjs` in this directory must be imported here,
  which `entry-points.test.mjs` checks. Change nothing else. Commit
  `fix(op-015): run every hygiene test file in test:scripts`, signed off.
  Prerequisites: T002.
  Modifies: `scripts/hygiene/index.js`.

### Evidence

- [ ] T004 [US1] On the green commit, run the commands in plan.md "Test approach", step 3: the guard alone; the
  directory and file-by-file `node --test` runs with equal `# tests` counts; `pnpm test:scripts` three times with
  its counts and the grep for test names from the three wired files; `pnpm hygiene`; `pnpm test:terminology`. Write
  the commands, the commit SHAs (red and green), the T002 red output and the results, redacted with
  `tooling/speckit/bin/redact-sandbox-paths.sh`. A failing run is recorded as failing, rerun once alone, and reported
  to the orchestrator; do not change timeouts, concurrency or other tests. Commit
  `docs(op-015): record test:scripts evidence`, signed off.
  Prerequisites: T003.
  Adds: `ops/015-test-entry-point-guard/evidence/test-scripts.md`.

## Dependencies

T001 → T002 → T003 → T004. All sequential (no `[P]`): the green change only follows a recorded red commit, and the
evidence needs the green commit.
