---
phase: 4
round: 7
reviewer: reviewer-renata
verdict: changes_requested
base: f22923a036f44dd20b7cad41740f68922dadda10
head: 84904ccc0da31f2c3256a9a3ceb76c4e75453f76
tdd_check: fail
lenses: [rust-host, ci-perf, docs-hygiene, lit, svelte]
---

# Phase 4 review, round 7

Candidate: 84904ccc (tested candidate SHA for every check below). Change under review: `git diff f22923a0..84904ccc`.
The part new since round 6 is the merge of `origin/main` (d84583ed) and the OP-05 fix chain: a6ea8f23 (FR-019, T054),
8f91d389 (scaffold), d8138d9c (red, `fix-6`), a2abdc73 (green), 557753d5 (fix note and evidence), 84904ccc (red/green
check outputs). Architect Andy does not apply (`architecture-check.sh required` prints `{"applicable":false}`), so this
round binds no receipt.

The OP-05 fix itself is correct and complete; I found nothing wrong in it. The verdict is `changes_requested` only
because `tdd-check.sh 4`, re-run on this candidate, reports `fail`. Each problem it lists is a blocking finding under
the review procedure. Both come from the tooling and the merge, not from 006's own work (R7-01, R7-02, and the test
quality section). A tooling fix (Studio #220) or a written operator decision can clear them. Nothing in 006's code or
tests needs to change for this.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R7-01 | blocking | red-first | ci-perf | `reviews/phase-4/tdd-check.json` (`problems[0]`); `.specify/extensions/story/scripts/tdd-check.sh:151` | `tdd-check.sh 4` on 84904ccc: "final tests on scaffold: unusable red evidence (exit 2, expected assertion exit 1)". In `check-final-tests-on-scaffold.log` the exit 2 has two causes, cargo (E0433 `cannot find settings in studio_core` at `crates/studio-core/tests/settings_health.rs:13:18` and `:14:18`) and mission-shell (TS2307 / file-level "Cannot find module/package" in `packages/mission-shell/test/logic/{host-settings,late-results,settings-parity,settings-surface}.test.ts`). All of these files came in through the merge of `origin/main` (d84583ed, mission 030). `tdd-check.sh:151` takes every test file changed since `base.sha` (`story_test_changes`, `common.sh:95-98`), and these files cannot build on scaffold 9fda09c2, which predates the `settings` module. No file of 006's own adds to the exit 2. This is a tooling artifact, filed as Studio #220 (open). | Fix the final-test selection (Studio #220) and re-run `tdd-check.sh 4`, or have the operator accept this gap in writing for this phase. No change to 006's code or tests. |
| R7-02 | blocking | red-first | ci-perf | `reviews/phase-4/tdd-check.json` (`problems[1]`, `final_tests_on_base_reason`); `.specify/extensions/story/scripts/tdd-check.sh:151` | `tdd-check.sh 4` on 84904ccc: "final tests on base: unusable red evidence (exit 2 ...)". `check-final-tests-on-base.log` shows the same causes on base f22923a0: cargo E0433 in `crates/studio-core/tests/settings_health.rs:13-14` (030's `use studio_core::settings::…` lines) and the four mission-shell test files from 030. The other failures on base are assertion failures (exit 1), which the check accepts: the node files `scripts/gate-proof/gate-proof.test.mjs` and `tooling/speckit/test/constitution-ii.test.mjs` (both from the earlier merge 52477f33) and `packages/mission-shell/test/logic/settings-boundary.test.ts` (030). At round 5 (3d5a4de1, before the 030 merge) the same check gave base exit 1 and scaffold exit 1. Same tooling artifact as R7-01. | As R7-01. |
| R7-03 | note | other | ci-perf | `packages/mission-ui/test/drift-part-selectors.test.ts:6`, `packages/mission-ui/test/wp-part-selectors.test.ts:5` | I also ran `pnpm typecheck` across the workspace. It exits 2 with TS2307 for `@spec-kitty/elements/custom-elements.json`, which is not installed here. Both files are outside this phase's diff, and this gate is dormant on purpose (`.github/workflows/ci.yml:124-125`, `gates/dormant.json`). The CI gate that applies, mission-shell typecheck and logic tests, passes. | None for this phase. |
| R7-04 | note | test-quality | rust-host | `reviews/phase-4/check-final-tests-on-base.log`, `check-final-tests-on-scaffold.log` (`story-test: cargo: unusable (build error)`) | Because the cargo suite stops on the 030 build error, the base and scaffold runs never execute 006's own Rust test files (`owner_scan_blocking.rs`, `packaging.rs`, `readiness_race.rs`, `test_dirs.rs`, `common/`). For this candidate, their red evidence comes only from the red commits (`phase`, `fix-2`, both exit 1 in this run) and from round 5's base/scaffold exit 1. | None. Once #220 is fixed, the re-run should show those files red on base and scaffold again. |
| R7-05 | note | scope | rust-host | 8f91d389 `crates/studio-core/src/settings/health.rs` (+3 lines) | 8f91d389 is a second scaffold for the phase. It is not in `scaffold.sha`, which allows only one scaffold and holds 9fda09c2. It adds only the named arm, with an `unimplemented!("OP-05: …")` body, and touches no test file. `round-6-fixes.md` gives the reason: `red.sh` records only exit 1, and the merged tree did not compile. That is consistent with the procedure. | None. |

## Contract fidelity

- **FR-019 (spec.md:334-343, a6ea8f23), which amends 030 FR-016.** `mission_status_health`
  (`crates/studio-core/src/settings/health.rs:16-40`) now has a named arm,
  `DegradedReason::SupervisorPanicked => (Availability::Unavailable, Some(Reason::Crashing))` (line 29). It sits ahead
  of the `None` arm, matches without looking at `status.state`, and so holds for every `SupervisionState`. The match
  over `DegradedReason`, `MissingReason` and `SupervisionState` has no wildcard or catch-all arm, so totality is
  still checked at compile time. The module and function doc comments cite FR-019 beside FR-016, and the arm comment
  cites Studio #217, which I confirmed is open.
- **Operator decision OP-05, option A (round-6.md).** Followed exactly. `specs/030-tool-vocabulary/spec.md` is
  unchanged since the merge, and so are the Rust and TypeScript vocabularies (`settings/tools.rs`,
  `packages/mission-ui/src/contract/settings/*`) and the fixtures. `git diff d84583ed..HEAD` touches only `health.rs`
  and `settings_health.rs` in code. No `Reason` was added, so Principle III (both sides change together) is not
  engaged.
- **Consumers.** In the Rust and TypeScript sources, `mission_status_health` is used only by its test.
  `connection_state_hint` for `(Stopped, SupervisorPanicked)` (FR-005, README.md:415) is a separate mapping and is
  unchanged. A panicked supervisor now reads as `unavailable`/`crashing` in the settings row and as
  `degraded: service-missing` in the hint. These agree.
- **Tasks.** Every task under `## Phase 4:` is ticked, T054 included (`tasks.md:1252`). It has a traceability row
  (`tasks.md:1287`) and a prerequisite row (T053-R2). Since the merge, nothing outside T054's declared files has
  changed apart from review evidence and spec/tasks. `round-6-fixes.md` says "spec.md … unchanged"; it means the
  fixer did not change them. The spec change is the planner's commit a6ea8f23, which the note names.

## Test quality

- **Red for the right reason.** `red-fix-6.log` and this round's fresh `check-red-fix-6.log` show cargo exit 1 with one
  failing binary, `crates/studio-core/tests/settings_health.rs`. Three tests fail (the new row and the two combination
  tests), each by panicking at the scaffold's `unimplemented!` at `health.rs:27:13`. That is missing behaviour, not a
  setup error. The other 7 tests pass, and every other suite exits 0.
- **No weakening after red.** `git diff d8138d9c..HEAD -- crates/studio-core/tests packages` is empty. The red commit
  makes the tests stricter: `SupervisorPanicked` joins `reasons()` and `expected()`, and the combination count goes
  from 25 to 30. The two `ServiceEndpoint::loopback(..).expect("a non-zero port")` edits are needed because of 006's
  phase 2 API change (40d783c1). They change no assertion.
- **Observable and can fail.** `supervisor_panicked_is_unavailable_crashing_in_any_state` uses `assert_row`, which
  calls `assert_eq!` for each of the five states (`settings_health.rs:107-112`), so a wrong value in any state fails
  the test. There is no `#[ignore]`, conditional assertion or mock. The `other => panic!` arms in the test's `expected()`
  oracle are fail-loud guards, not wildcards that would let a mapping through.
- **Base and scaffold sides, my own analysis of this round's logs.** Every exit-2 cause comes from a file that
  mission 030 brought in through the merge of `origin/main`:
  - cargo: `settings_health.rs:13-14`, the `studio_core::settings` imports;
  - mission-shell svelte-check and logic: `host-settings.test.ts`, `late-results.test.ts`, `settings-parity.test.ts`
    and `settings-surface.test.ts`.

  The previously committed run blamed `settings_parity.rs` and `settings_canonical.rs` instead. Which crate cargo
  reports first varies between runs, and all three are 030 files. The only 006 edits to a merge-introduced file are
  the red rows in `settings_health.rs` (d8138d9c, lines 49, 74, 93-94, 150-157, 162, 209). The compile errors are at
  lines 13-14, which are 030's lines. **None of 006's own test files causes an exit 2 on base or on scaffold.** The
  two node exit-1 files on base and scaffold (`gate-proof.test.mjs`, `constitution-ii.test.mjs`) come from the earlier
  merge 52477f33. They are assertion failures, which the check accepts.
- **Scaffold 9fda09c2.** It is signature-only (reviewed in earlier rounds). In this run the final tests do not pass
  against it (exit 2, not 0). Because of R7-01, though, that exit is not the assertion-only red the check requires.
- **Lenses lit and svelte.** They apply this round only because the merge brought in 030's `packages/mission-shell`
  and `packages/mission-ui` changes, which landed on main through their own reviews (#199). 006 changes nothing under
  `packages/`. The shell gates pass on the candidate: svelte-check has 0 errors, and the logic tests pass 603/603.

## Checks run

All checks ran on candidate **84904ccc0da31f2c3256a9a3ceb76c4e75453f76** in the review worktree, with fresh cargo target
directories under the session scratchpad (`CARGO_TARGET_DIR` and `STORY_CARGO_TARGET_DIR` set; nothing built into the
main checkout's `target/`).

| Command | Result |
|---------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (the committed `tdd-check.json` had head 557753d5, not HEAD) | exit 0, status **fail**. Red commits `phase` 1, `fix-2` 1, `fix-6` 1; head 0; final tests on base 2; final tests on scaffold 2. Outputs regenerated: `tdd-check.json` (head 84904ccc) and the `check-*.log` files. The problems are R7-01 and R7-02. |
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo build -p studio-core --examples --frozen && cargo test --workspace --frozen` | exit 0. 43 test-result lines, 337 passed, 0 failed. `settings_health`: 10 passed. |
| `npm run hygiene` | exit 0. sync-check in sync, 0 findings. |
| `pnpm lint` | exit 0 |
| `pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic` (the CI mission-shell gate) | exit 0. svelte-check 0 errors / 0 warnings; 23 files, 603 tests passed. |
| `node --test scripts/gate-proof tooling/speckit/test/constitution-ii.test.mjs` | exit 0, 117/117 |
| `pnpm typecheck` (workspace-wide, dormant gate) | exit 2, see R7-03. Outside the phase; a dormant gate. |
| Rest of `pnpm test:scripts`, `pnpm test` workspace-wide | not run as separate commands. The tdd-check head run (`check-head.log`) ran the story suites (node, contract, cargo, mission-shell) on 84904ccc, and every suite exited 0. |

## Earlier findings

- **OP-05 (round 6, blocking): resolved.** The merged tree compiles. Option A is implemented as a named
  `SupervisorPanicked` arm returning (`Unavailable`, `Some(Crashing)`) in every state, with no wildcard
  (`health.rs:28-29`, a2abdc73). The red test came first: `fix-6` d8138d9c is recorded in `red-commits`, and this
  round's re-run confirms exit 1 for the right reason. The FR-019 amendment cites 030 FR-016 and #217, and
  `specs/030-tool-vocabulary/spec.md` and the vocabularies and fixtures are unchanged. Every check I ran passes except
  the `tdd-check` artifact in R7-01/R7-02 (and the dormant, out-of-phase workspace typecheck in R7-03).
