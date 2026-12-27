# Tasks: Allow @types/node 22.x in the op-001 guard

**Input**: [op.md](op.md), [spec.md](spec.md), [plan.md](plan.md)

**Tests**: required. Class `bounded-op`. The red test is a Node test file (`*.test.mjs`), so the red commit is
tests-only and no `tdd-exempt.md` is needed (no Rust).

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

## Phase 1: Allow @types/node 22.x in the op-001 guard

**Goal**: the root `package.json` may pin any exact `@types/node` `22.y.z`; other majors, ranges, tags and inexact
versions fail; every other op-001 guard is unchanged (US1, FR-001 to FR-004).

**Independent test**: `node --test scripts/hygiene/dependabot-ignores.test.mjs` passes on the green commit and its
three new `@types/node` tests fail on the red commit (plan.md, "Test approach").

### Tests (red) for User Story 1

- [ ] T001 [US1] In `scripts/hygiene/dependabot-ignores.test.mjs`, as plan.md "The test file" describes: extend the
  header comment; load `./types-node-pin.mjs` with a top-level dynamic import that records a load error, and add the
  `allowed(spec)` helper; add the three group 4 tests (accepted values and `TYPES_NODE_MAJOR === 22`; refused
  values, each labelled; the live root `package.json` value through `allowed`); remove only the line
  `assert.equal(dev['@types/node'], '22.20.4');`. Do not create `scripts/hygiene/types-node-pin.mjs` or change any
  other file or assertion.
  Prerequisites: none.
  Modifies: `scripts/hygiene/dependabot-ignores.test.mjs`.
- [ ] T002 [US1] Commit T001 alone (`test(op-016): check @types/node as an exact 22.y.z pin`, signed off). Run
  `.specify/extensions/story/scripts/red.sh 1 phase`. Expected: `tests_only: true`, `red: true`, `recorded: true`,
  and `red-phase.log` showing exactly the three new `@types/node` tests failing with the "module or export is
  missing" message and every other test of the file passing. If the log does not show that, fix the test, amend
  this red commit and run `red.sh` again. Keep the redacted output of
  `node --test scripts/hygiene/dependabot-ignores.test.mjs` on this commit for T004.
  Prerequisites: T001.
  Adds (written by `red.sh`): `ops/016-types-node-major-guard/reviews/phase-1/red-phase.log`,
  `ops/016-types-node-major-guard/reviews/phase-1/red-commits`.

### Implementation for User Story 1

- [ ] T003 [US1] Add `scripts/hygiene/types-node-pin.mjs` as plan.md "The module" describes: header comment (op 016,
  triage 023, major fixed at 22 by operator decision, moves with `engines.node` and the Dependabot ignore),
  `export const TYPES_NODE_MAJOR = 22;` and `export function typesNodePinAllowed(spec)` (string and full match of
  `^22\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$` built from the constant). No I/O, no import. Change nothing else. Commit
  `test(op-016): allow any exact @types/node 22.y.z in the op-001 guard`, signed off.
  Prerequisites: T002.
  Adds: `scripts/hygiene/types-node-pin.mjs`.

### Evidence

- [ ] T004 [US1] On the green commit, run the commands of plan.md "Test approach", step 3:
  `node --test scripts/hygiene/dependabot-ignores.test.mjs`, `pnpm test:scripts` with its counts, `pnpm hygiene`,
  and `git diff --stat` from the base, showing only `scripts/hygiene/dependabot-ignores.test.mjs`,
  `scripts/hygiene/types-node-pin.mjs` and `ops/016-types-node-major-guard/` changed. Write the commands, the red
  and green SHAs, the T002 red output and the results, redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`.
  Any scratch edit of `package.json` is reverted and never committed. A failing run is recorded as failing, rerun
  once alone, and reported to the orchestrator. Commit `docs(op-016): record test evidence`, signed off.
  Prerequisites: T003.
  Adds: `ops/016-types-node-major-guard/evidence/test-scripts.md`.

## Dependencies

T001 → T002 → T003 → T004. All sequential (no `[P]`): the module only follows a recorded red commit, and the
evidence needs the green commit.
