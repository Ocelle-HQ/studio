---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 46d672a020ddb98c05284f8f3147256360412c57
head: ffc60982e9b2554e782b34a91a242557f62a952e
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 3 review, round 1

Candidate under test: `0c7f26b` (green). HEAD `ffc6098` only adds the red/green check's own output under
`reviews/phase-3/` (`git diff 0c7f26b ffc6098 -- . ':(exclude)specs/014-story-test-ts-suites'` is empty), so the code
at HEAD is the candidate's. Change class `governance-security`; lenses security, ci-perf, docs-hygiene
(`review-plan.mjs current`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | tooling/speckit/extensions/story/scripts/common.sh:132-143, :214-217; tooling/speckit/test/tdd-check.test.mjs:206-370 | No test checks that the flow sends a non-empty `uncovered` list or an empty selection on to the runner. US3-4 and US3-6 say "**When** `red.sh` or `tdd-check` runs". The only tests for them are at the runner level (`story-test-exit.test.mjs:800`, `:810`), and they set `STORY_TEST_UNCOVERED`/`STORY_TEST_REQUIRED` directly. The stub tests in `tdd-check.test.mjs` print `uncovered=` but never assert its value (`:367` matches `uncovered=\S*`), and they never run an empty selection. **Mutation evidence:** I ran a disposable worktree of `0c7f26b` with `story_run_tests_at` changed to export `STORY_TEST_UNCOVERED=""` always and to leave out `STORY_TEST_REQUIRED` when the selection is empty. That silently turns a docs-only phase into a hand run of every suite present, which is the fail-open US3-6 forbids. `tdd-check.test.mjs`, `story-test-exit.test.mjs` and `story-suites.test.mjs` still passed 158 of 158, and `story-test-fixtures.test.mjs` with `story-test-worktree.test.mjs` passed 33 of 33. The code is correct today (my probes P1 and P3 below), but no test would catch a regression in it. In a governance-security change, a fail-closed rule that no test protects is a weaker rule. | Add flow-level tests (stub runner is enough) that fail under the mutation above. (a) `red.sh` and `tdd-check.sh` on a phase whose range adds an uncovered test file (for example `apps/storybook/tests/a.spec.ts`) give the runner a non-empty `STORY_TEST_UNCOVERED` naming the file, and the result is 2 / not recorded. (b) A range with no owned path gives the runner `STORY_TEST_REQUIRED` set and empty, and the result is 2. Add a red commit for these tests per the fix procedure. |
| R1-02 | blocking | tooling/speckit/extensions/story/scripts/red.sh:35-38; tdd-check.sh:89-91; tooling/speckit/bin/story-test.sh:109-111 | Two new paths that the implementer chose (design notes 1 and 3) have no test. (1) An empty selection with the caller's `STORY_TEST_SUITES` set is still 2. The runner exits in `unusable` before it reads `STORY_TEST_SUITES`, so a change that moved the empty check after the union would go unnoticed. (2) When the selection fails, `red.sh` prints `status: unavailable`, records nothing and exits 2, and `tdd-check.sh` reports `unavailable`. Neither has a test, and the skill requires a test for each error path. My probes (P3, P4) show both behave as described today. | Add tests: the runner with `STORY_TEST_REQUIRED=''` and `STORY_TEST_SUITES=node` gives 2 with the empty-selection line, and runs no suite; `red.sh` and `tdd-check.sh` with an unresolvable `base.sha` give `unavailable` (red.sh exit 2, no `red-commits` line). |
| R1-03 | note | tooling/speckit/bin/story-suites.mjs:94-100, :128 | `packages/mission-shell/test/**/*.spec.ts` is treated as covered by mission-shell. It is not `uncovered` and not `svelte_only`, yet neither vitest project includes `*.spec.ts` (`packages/mission-shell/vitest.config.ts`), so only svelte-check sees it. Plan D4 says `uncovered` covers "every `*.spec.ts`". spec.md:352-353 says a file under `test/**` that is not a `*.test.ts` is a helper covered by the suite. The implementation follows the spec, which ranks higher. This fails closed for red evidence (a runtime-only red `.spec.ts` gives 0, not 1), but the file's runtime assertions go unnoticed. | Optional: list such files in `svelte_only` so the log says that their runtime assertions did not run, or ask the operator to settle the plan/spec wording. |
| R1-04 | note | tooling/speckit/extensions/story/scripts/common.sh:221-228; tooling/speckit/bin/story-setup.sh:68-81 | Manifest names from `git diff --name-only` are passed to `git checkout`/`git rm` as pathspecs. A committed directory named like pathspec magic (for example `:(glob)*`) would widen the overlay and the restore to other files. Both sides would widen in the same way, and the paths come from the phase's own commits, so the risk is low. `story-setup.sh` already refuses absolute and `..` paths. | Optional hardening: `git --literal-pathspecs` (or `:(literal)`) in both loops. |
| R1-05 | note | specs/014-story-test-ts-suites/reviews/phase-3/measurements.md:59-76 | Rulings on the implementer's five design notes. **1 (empty selection is 2 even with `STORY_TEST_SUITES`): acceptable.** data-model.md "Selection" (`suites` empty → run exit 2) and US3-6 state it outright. Plan D4's `REQUIRED ∪ SUITES` is the run set for a non-empty selection. FR-009 lets an override add suites, but it cannot create evidence for a phase that owns no path. Its test is R1-02. **2 (`deleted` option, `--no-renames`): acceptable.** It is an additive option: the contract's `select(paths, {testPathspec})` signature still holds, a deleted file still selects its owners, and a rename becomes a deletion plus an addition, so the new name is still checked for coverage. The contract could mention the option (docs only). **3 (selection failure → `unavailable`, red.sh exit 2): acceptable.** It fails closed and matches red.sh's existing dirty-tooling `unavailable` exit 2. Its test is R1-02. **4 (extension 2.1.0 → 2.2.0): acceptable.** D11 says to follow existing practice, phase 1 (`d0a2169`) bumped the version the same way, and `sync-check` passes. **5 (fixtures that change a shared input hold all four roots): acceptable.** This follows from US3-10/SC-006 (an absent root is 2), so it is not a weakening. | None. No operator decision is needed. |

## Contract fidelity

- **story-suites.mjs vs contracts/story-suites.md and plan D4.** Shared files and directories (`:21-32`), `contract`,
  `node` (including `gates/plants/**`, `tooling/speckit/test/**`), `cargo` and `mission-shell` (with
  `MISSION_SHELL_DIRS`, held to the `workspace:` closure by the drift test) match the table. `uncovered` is every
  changed `test_pathspec` file whose runner suite is not selected. `svelte_only` is mission-shell `test/**/*.test.ts`
  outside `test/logic/`. The feature directory (CLI `--feature`) and `knowledge/speckit-flows/runs/` are ignored.
  Output order is fixed. A git or usage error is exit 2 with nothing on stdout. My boundary probes (selection of
  single paths with the real `test_pathspec`) agree with the table:
  - `gates/plants/a/b.selftest.ts` selects node and is uncovered;
  - `gates/x/y.selftest.ts` selects nothing and is uncovered;
  - `vendor/ocelle/x/a.test.ts` selects mission-shell and is uncovered;
  - `scripts/contract/sub/a.test.mjs` selects node, which matches the runner's split;
  - the one deviation is R1-03.

  An injected `--output=` revision is rejected by `rev-parse --verify` (exit 1, no file written).
- **Flow wiring (T033/T034, data-model "Runner environment").** `story_select` runs once per `tdd-check` (base..HEAD)
  and once per `red.sh` (base.sha..red sha), and `story_use_selection` sets the same three values for every later
  `story_run_tests_at`. The clean environment still removes every caller `STORY_TEST_*` except `STORY_TEST_SUITES`,
  so a caller's `STORY_TEST_REQUIRED`, `UNCOVERED`, `SETUP_OVERLAY` or `OVERLAY` cannot reach a run. Probe P5: a
  caller's `STORY_TEST_ONLY=contract` did not narrow a red run (`run set: node (required: node)`).
- **D3 setup overlay (T034/T035).** The overlay is applied only to the base and scaffold runs (`tdd-check.sh` sets
  `story_setup_overlay` after the red re-runs and clears it before HEAD). HEAD's deletions are overlaid with `git rm`.
  `story-setup.sh` restores or deletes each file after the install, refusing absolute and `..`/`.` paths. Final test
  files that are also manifests stay overlaid (`grep -vxF`). Covered by the stub test and the three real D3
  fixtures, which passed.
- **Runner (T036, data-model "States").** A flow run (`STORY_TEST_REQUIRED` set) runs exactly the required suites
  plus `STORY_TEST_SUITES`. Uncovered gives 2 and names each file. An empty selection gives 2. An absent root or
  zero files gives 2. A hand run logs each suite it leaves out. The run set is logged.
- **#62 / FR-010.** No retry anywhere. The stub test asserts one invocation per worktree, `status: fail`,
  `head_exit` 1 and the test named.
- **Docs (T037, D10, FR-014).** `story-config.yml` comments, the `story-test.sh` header (the "#8 unblocks" and
  "default node,cargo" lines are gone, `STORY_TEST_NODE_FILES` is test-only, a SKIPPED file is 2), the `tdd-check.sh`
  header (selection scope, CI as regression gate, D3, no retry), `docs/development-workflow.md` (new section, and the
  "Tests that need npm packages are skipped" bullet replaced) and `docs/ci.md` (`test:story-flow`) are all as
  required. D12/D14 wording belongs to phases 4/5.
- **Tasks.** T027-T038 are ticked and their work is present. No file outside the phase's scope changed:
  `.github/` is untouched, and `package.json` only adds `story-suites.test.mjs` to `test:scripts` (D13, FR-015).

### Lenses

- **security:** the clean environment is intact; `STORY_TEST_SUITES` can only add. The new flow variables cannot be
  injected by a caller. Every failure path fails closed (P1, P3, P4). The overlay path checks are sound, with the
  hardening note R1-04. The weakness is R1-01: the flow's fail-closed wiring has no test.
- **ci-perf:** CI jobs are unchanged. `test:scripts` grows by one fast file (454 tests in 33.8 s). The D3 fixtures
  add about 1 min 46 s to `test:story-flow` (not in CI). Flow worktrees now run only the selected suites (P2), which
  removes phase 2's extra mission-shell run per worktree.
- **docs-hygiene:** the docs match the behaviour (above). `npm run hygiene` reports only the 17 `private-repo-ref`
  findings on gate and acceptance record lines (`approvals.md`, `reviews/phase-{1,2}/operator-accepted.md`,
  `triage/014-...md`), which the operator's `hygiene-deferral` gate (`3e50484`) defers to landing. There are no other
  findings.

## Test quality

- **Red evidence.** `red-phase.log` (red `ec6012d`, judged by phase 2's runner) shows the four new or changed files
  failing on their assertions. `story-suites.test.mjs` fails with "exports no select(...)" (caught dynamic import,
  no load error). The other files fail as `measurements.md` T031 explains. 77 `not ok` lines, none from setup.
- **Changes after red** (`git diff ec6012d 0c7f26b -- tooling/speckit/test`): two, both acceptable.
  `tdd-check.test.mjs:360-361` adds `red()` and asserts `recorded: true`, which is stricter.
  `story-test-fixtures.test.mjs:606` adds a passing `scripts/fx.test.mjs` to the D3 layout. That corrects the
  fixture to hold every suite root its own comment promises: without it, the exports case was correctly 2 for a
  required `node` with no files. No assertion was removed or loosened.
- No `skip`/`only`, no assertion-free or conditional assertions. Output quoted in assertion messages is defanged.
- **Gaps:** R1-01 (flow wiring of US3-4/US3-6, which survives the mutation) and R1-02 (the empty selection with
  `STORY_TEST_SUITES`, and selection failure). Everything else in US3-1..12 and US4-1 has a test: US3-11 from
  phase 1, US3-8 from phase 1 plus probe P5, US3-5 at `tdd-check.test.mjs` "a red commit whose red test is outside".

## Checks run

All checks ran on the working tree at HEAD `ffc6098`, whose code equals the candidate `0c7f26b` (see the top).

| Command | Result |
|---|---|
| `pnpm test:scripts` | pass, 454/454, 33.8 s |
| `pnpm test:story-flow` | pass, 33/33, 3 min 8 s |
| `npm run hygiene` | `sync-check` in sync. `check-hygiene` exit 1 with 17 `private-repo-ref` findings, all on gate and acceptance record lines and covered by the operator's `hygiene-deferral` (`3e50484`). No other finding. |
| `npx eslint --max-warnings 0` on `story-suites.mjs` and the four changed test files | pass |
| `shellcheck` | not run: not installed here, and not a project check (no CI or package.json use) |
| `tdd-check.sh 3` | not re-run. `tdd-check.json` (status `pass`, red `ec6012d` exit 1, base 1, head 0, no problems) was recorded at `0c7f26b`. HEAD `ffc6098` is that check's own output commit, with no code change. |
| Probes (disposable fixture repositories with the real runner and flow scripts, not committed) | P1: a red commit adding `apps/storybook/tests/a.spec.ts` gives exit 2, not recorded, with the file named. P2: a node-only red commit with `packages/mission-shell` present runs `node` only. P3: a docs-only commit with caller `STORY_TEST_SUITES=node` gives 2 (empty selection). P4: an unknown `base.sha` makes `red.sh` print `unavailable`, exit 2, with no `red-commits`, and `tdd-check` print `unavailable`. P5: caller `STORY_TEST_ONLY=contract` does not narrow the run. |
| Mutation (disposable worktree of `0c7f26b`, removed) | Dropping uncovered and the empty selection in `story_run_tests_at`: 158/158 and 33/33 still pass. This is R1-01. |

## Earlier findings

This is round 1 of phase 3. Carry-overs from earlier phases:

- **Phase 1 R1-06** (an empty selection, an absent root or zero files gives 2): **resolved.** `story-test.sh:109-111`
  and the absent-root/zero-files checks. Tests at `story-test-exit.test.mjs:810-847` cover all four suites' absent
  root, zero files and the empty selection, and all pass. Probe P3 confirms the empty selection through `red.sh`.
  Its flow-level test is still missing (R1-01).
- **Phase 2 R1-06** (flow worktrees run only the selected suites): **resolved.** `story-test.sh:109-117` runs
  exactly REQUIRED ∪ SUITES. Probe P2 runs `node` only with `packages/mission-shell` present. The implementer's
  mission-shell-only fixture shows `run set: mission-shell` in all four logs (`measurements.md`). `check-head.log` of
  this phase lists all four suites because it changes `tooling/speckit/**`, a shared input.
