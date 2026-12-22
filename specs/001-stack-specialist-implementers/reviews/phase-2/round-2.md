---
phase: 2
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: acc72f090be32c13260db51564d9a69f3ebc16ca
head: a2bd16be48e1c612aad3b5d6c631dbbd323ecbe2
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 2 review, round 2

The fixes for R1-02, R1-03 and R1-04 are correct and come with red tests. The code of this phase has no blocking
finding. The verdict is still `changes_requested` because the automatic red/green check is `fail`. It fails on the
same three environmental hygiene tests as in round 1 (the check worktree lacks the `yaml` package). The operator has
now accepted this gap in writing for phases 2-8 (`approvals.md:12`, `tdd-gap-phases-2-8 accept`). The skill still
makes a tdd-check problem a blocking finding, and `verdict.sh` does not accept an approval with `tdd_check: fail`. The
implementer has nothing to change. The operator decides at the escalation gate.

The candidate is `a2bd16b`. Its code is the code of `b1aeda5`: `7534afd` adds the fix note, `548c40c` the approval row
and `a2bd16b` the check evidence.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | specs/001-stack-specialist-implementers/reviews/phase-2/tdd-check.json | I re-ran `tdd-check.sh 2` on the candidate, because the recorded `head` was `548c40c` and not HEAD. It gives `status: fail`, "tests fail at HEAD (exit 1)". Both red commits exit 1, the final tests exit 1 on base, and `cargo test` passes. In `check-head.log` the only failures are `cargo-pins.test.mjs` test 9 (line 405), `operator-id.test.mjs` test 6 (line 647) and `rust-toolchain.test.mjs` test 5 (line 916), the same as in round 1 and phase 1. In the main checkout `npm run test:scripts` passes 391/391. The operator's written acceptance (`approvals.md:12`, `tdd-gap-phases-2-8 accept`) covers this gap for phase 2. | No code change. The operator decides at the escalation gate whether to accept the phase on the recorded gap acceptance. The environment fix belongs to mission 014 phase 1 (#63). |
| R2-02 | note | specs/001-stack-specialist-implementers/contracts/route-cli.md:27 | The exit-1 refusal list does not name the two refusals added in this round: "git not found in ..." (`route-implementer.mjs:115`) and a record path that resolves outside the feature directory (`route-implementer.mjs:156-176`). The code is stricter than the contract says, and the fix note says so. It is not a bypass. | Add both refusals to the contract's exit-1 row in a later documentation pass. |
| R2-03 | note | tooling/speckit/bin/route-implementer.mjs:166-174 | A dangling `route.json` symlink whose target lies inside the feature directory is refused with "resolves outside <feature>". `realpath` fails on the dangling link, and `real === null` gives the same message. This fails closed, but the reason given is wrong for this case. | Optional: say "is a dangling symlink" when `realpath` fails. |

## Contract fidelity

- **Tasks:** T006-T019 of `## Phase 2:` are still ticked, and no open task remains in the phase. The round-1 fix
  changes only `tooling/speckit/bin/route-implementer.mjs`, `tooling/speckit/bin/lib/phase-paths.mjs`, the router
  test file and the phase's review records. Nothing outside the phase changed.
- **R1-02 (git from fixed locations):** `route()` now passes its resolved git to `topLevelDirs(root, gitBin)`
  (`route-implementer.mjs:200`, `phase-paths.mjs:109-110`). `git show` uses the same git (`:117`, `:146`). The header
  comment now states the guarantee correctly and says that `route.sh` uses the caller's git. `topLevelDirs` keeps the
  default `'git'` for its other callers, which is unchanged behaviour. In my probe, `PATH=/nonexistent` with the node
  binary given by absolute path still routed phase 3 with exit 0.
- **R1-03 (missing git):** `requireGit` refuses with its own message before the tree listing (`:115`, `:200`).
  `agentAtHead` re-throws a `Refusal` and returns `null` only when `git show` itself fails (`:145-150`). So a missing
  git can no longer show up as `profile_section: null` or as "differs from HEAD".
- **R1-04 (record confinement):** `confineRecord` (`:156-176`) resolves the deepest existing part of the record path
  and refuses unless it lies inside the feature's real path. It runs in both modes before the record is read
  (`:226`), and the write uses flag `wx` (`:250`), so it neither follows a final symlink nor overwrites. My probes in a
  disposable worktree (not committed): `reviews/phase-3` symlinked outside the repository was refused and nothing was
  written there. `reviews/phase-3` symlinked to `phase-1` inside the feature routed normally. A dangling `route.json`
  link inside the feature was refused and its target was not created (R2-03 is about the message). A `route.json`
  linked to `spec.md` was refused as unreadable JSON. A real record was written once and a second `--record` run
  accepted it without rewriting. The prefix check uses `featureReal + sep`, so a sibling directory with the same name
  prefix does not pass.
- **R1-05:** deferred by the operator, as the fix note records. It follows the contract's wording.
- **Security lens:** no new dependency, permission, trigger or secret. The round narrows the trust in the caller's
  environment (`PATH`) and in the file system below the feature directory. git runs with fixed argument lists. The
  role separation the phase exists for is unchanged: a reviewer profile is still refused in the configuration and in
  a record. The only thing that changes outside the code is the contract text (R2-02).
- **Docs-hygiene lens:** the changed code, comments, tests, fix note and committed logs contain no home, user or
  temporary paths (the logs use `<tmp>` and `<repo>`), no personal data and no bare legacy issue numbers. `npm run
  hygiene` reports 0 findings. The contract lags the code (R2-02).

## Test quality

- The five new tests in `tooling/speckit/test/route-implementer.test.mjs` run on fixture repositories. They assert the
  exit code, the exact stdout line, the refusal text and that nothing was written outside. They have no `skip`/`only`,
  no conditional assertions and no mocks of the unit. The R1-03 test injects `gitBin: null` through the exported
  `route()` and checks both modes.
- Red `f190e00` (`check-red-fix-1.log`): four tests fail on their assertions for the right reason. Line 1846: the fake
  PATH git makes the router exit 1 ("fake git"). Line 1876: `route()` does not throw without git. Lines 1891 and 1919:
  the symlinked record paths route with exit 0. The fifth test (a real phase directory still records) passes at red,
  as a guard should.
- The red commit holds test files only. `git diff f190e00..HEAD -- tooling/speckit/test` is empty, and
  `git diff 6b96314..HEAD -- tooling/speckit/test` only adds the five tests and the `symlinkSync` import. No test was
  weakened, skipped or deleted after red.
- `check-final-tests-on-base.log` has 79 failing test lines: every test of this phase also fails on base. There is
  no `scaffold.sha`.

## Checks run

| Check | Candidate SHA | Result |
|-------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run, because the recorded `head` was `548c40c`) | a2bd16be48e1c612aad3b5d6c631dbbd323ecbe2 | fail: "tests fail at HEAD (exit 1)". The only failures are the three environmental hygiene tests (R2-01). Both red commits exit 1, final tests on base exit 1, cargo tests pass |
| `node --test` on `route-implementer`, `phase-paths`, `scope-check` and `studio-story-workflow` tests | a2bd16be48e1c612aad3b5d6c631dbbd323ecbe2 | pass, 96/96 |
| `npm run test:scripts` (main checkout, dependencies installed) | a2bd16be48e1c612aad3b5d6c631dbbd323ecbe2 | pass, 391/391, 0 skipped |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | a2bd16be48e1c612aad3b5d6c631dbbd323ecbe2 | pass, exit 0: sync-check in sync, 0 findings |
| `npx eslint` on `route-implementer.mjs`, `lib/phase-paths.mjs` and `route-implementer.test.mjs` | a2bd16be48e1c612aad3b5d6c631dbbd323ecbe2 | pass, no output |
| Boundary probes of `route-implementer.mjs` (disposable worktree, not committed) | a2bd16be48e1c612aad3b5d6c631dbbd323ecbe2 | as described under Contract fidelity and R2-03 |
| `shellcheck` | - | not run: no shell file changed in this round, and `shellcheck` is not installed here |
| `cargo fmt --check`, `cargo clippy -- -D warnings` | - | not run: this phase changes no Rust file (`cargo test` ran inside tdd-check and passed) |

## Earlier findings

- **R1-01 (blocking, tdd-check fail):** not resolved in the check itself. The check still fails on the same three
  environmental tests (R2-01). What changed is that the operator has now recorded the gap acceptance for phases 2-8
  (`approvals.md:12`), as round 1 asked.
- **R1-02 (note):** resolved, see Contract fidelity. Red test "R1-02: the router never runs a git from PATH" (`fix-1`).
- **R1-03 (note):** resolved. Red test "R1-03: a missing git is its own refusal" (`fix-1`).
- **R1-04 (note):** resolved. Red tests "R1-04: a symlinked reviews/phase-N or reviews directory ..." and "R1-04: a
  route.json that is a symlink outside the feature ...", plus the guard test (`fix-1`).
- **R1-05 (note):** deferred by the operator. That is acceptable for a note.
