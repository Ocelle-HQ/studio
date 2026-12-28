---
phase: 8
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: f07c75a86a08c60c1b75033f5c36ebdcf0fbf520
head: 36adf974564174fcadc1422dcf754c712dfb39b6
tdd_check: fail
lenses: [security, docs-hygiene, rust-host]
---

# Phase 8 review, round 4

This round reviews the fix for OP-01 of the operator's landing round 3 (SonarCloud S4036 in the amendment windows). It
also reviews the orchestrator's requirement that no scorecard test reach a real git or gh through PATH. It covers red
commit `7acebb2`, fix commit `9a7c107`, the fix note `f65ff22` and the evidence commit `36adf97`. OP-01 is resolved as
the fix note says. For the scorecard's test file, the tripwire requirement is met.

I found one blocking finding in the code: R4-02, a SonarCloud S7727 pattern in `profile-scorecard.mjs`. The verdict is
also `changes_requested` because the automatic red/green check is `fail` (R4-01). Both of its problems come from the
environment, and the operator has accepted both in writing.

The candidate is `36adf97`. Its code is the code of `9a7c107`: `f65ff22` and `36adf97` only change files under
`reviews/phase-8/` (`git diff --stat 9a7c107 HEAD`).

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 8` (exit 0): class `governance-security`, areas
`security` and `docs-hygiene`, `stack_lenses: [rust-host]`, `dropped_areas: []`. `rust-host` applies because the
`main` merges bring `Cargo.toml` into `git diff <base>..HEAD` (3 lines). The phase's own commits change no Rust file.
`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`, so this round binds no Architect
Andy receipt. Plan decision I1 still holds: the branch has no `docs/governance/` directory. No scorecard or snapshot
was created, and the scorecard was not run against the repository's records. The tests use fixtures only.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R4-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-8/tdd-check.json | The committed file had `head` `f65ff22`, not HEAD. I re-ran `tdd-check.sh 8` on `36adf97`. It returns `status: fail` with two problems. Problem 1 is "tests fail at HEAD (exit 1)". The only failures in `check-head.log` are `cargo-pins.test.mjs` (line 454), `operator-id.test.mjs` (line 766) and `rust-toolchain.test.mjs` (line 1035). These are the `yaml`-dependent hygiene tests. The check worktree has no npm dependencies, so the `yaml` suites are skipped (lines 14-16, 1081). In the main checkout `npm run test:scripts` passes 913/913. Problem 2 is "final tests on base: unusable red evidence (exit 2)". Test files that came in through the `main` merges import modules that do not exist at base (`check-final-tests-on-base.log`:1519, `scripts/supply-chain/check.mjs`). All three red commits exit 1 (`phase`, `fix-1`, `fix-3`), and `cargo test` passes in the check worktree (`check-head.log`:5746). The operator has accepted the first gap (`approvals.md:12`, `tdd-gap-phases-2-8`) and the second (`approvals.md:13`, `tdd-gap-merge-artifact-landing`). | No code change. The operator decides at the escalation gate whether the recorded acceptances cover this round. The environment fix is mission 014 phase 1 (#63). |
| R4-02 | blocking | other | security | tooling/speckit/bin/profile-scorecard.mjs:608 | The refusal message builds its list with `GIT_LOCATIONS.map(dirname)`. This is the pattern that SonarCloud reports as bug S7727 on PR #96: `.map` passes the index and the array to `dirname`. The operator's round recorded it as a blocking finding at `route-implementer.mjs:115` (`reviews/phase-2/round-3.md:32`). Phase 8's round 3 approves the fix `.map((p) => dirname(p))` (`reviews/phase-8/round-3.md:21`). The line came in with `d2b3f87` (phase 7 round 3 fix), so it is in this phase's change (`git diff <base>..HEAD`) and in a file this phase routes (`route.json`). It is new code for SonarCloud. It can count against the Reliability rating, which the operator requires green before merge. `landing-record.mjs:40` has the same pattern; that file is phase 7's. | Write `GIT_LOCATIONS.map((p) => dirname(p))` at `profile-scorecard.mjs:608`. This is a behaviour-neutral rewrite and no test can observe it, so no red test is needed. Orchestrator: apply the same change to `landing-record.mjs:40` (phase 7) and `route-implementer.mjs:115` (phase 2, OP-01 there). |
| R4-03 | note | test-quality | security | tooling/speckit/test/guard-rails.test.mjs:215 | The guard-rails test (phase 8, T060) runs `spawnSync('git', ['check-ignore', ...])`, which finds git through PATH. It never runs the scorecard script, and the fix note limits its audit to runs of the script (`card`, `cliWith`, `inModule`). Whether the orchestrator's requirement ("no scorecard test may reach a real git or gh through PATH") covers this file is a scope question for the orchestrator. I do not make it a blocking finding. SonarCloud may report it as S4036 if it analyses test files as main code. | Optional: run the first existing `GIT_LOCATIONS` entry there, as `profile-scorecard.test.mjs:52` now does. |
| R4-04 | note | security | security | tooling/speckit/bin/profile-scorecard.mjs:213, :217 | I could not check here whether SonarCloud's quality gate on PR #96 now passes. Both amendment-window calls now run `bins.git`. No `spawnSync`/`execFileSync` in the script runs a bare `git` or `gh` any more (lines 213, 217, 231, 528, 609). No NOSONAR was added. | None for this phase. Confirm the SonarCloud gate on the PR at landing. |
| R4-05 | note | docs-hygiene | docs-hygiene | docs/development-workflow.md:236-238; specs/001-stack-specialist-implementers/contracts/scorecard-cli.md:41 | The workflow doc names the fixed `gh` locations but not the rule for git. The script header (`profile-scorecard.mjs:24-28`) now covers the repository lookup, the amendment windows and the revert scan. The contract still says the refresh test uses "a stub `gh` on `PATH`" (phase 7 R4-05, still open for the planner). | Optional: one sentence in the workflow doc saying git also comes from a fixed location. Planner: reword the contract line. |

## Contract fidelity

- **OP-01 (S4036, amendment windows).** `amendmentWindows` (`profile-scorecard.mjs:211-221`) now runs `bins.git` for
  `log --first-parent --reverse` (:213) and for `show <commit>:<file>` (:217). The argv and options are unchanged.
  `bins.git` is set only by `cli()` (:605). It refuses before any work when no fixed-location git exists (:608).
  `amendmentWindows` is reached only through `main()`, after that check (:257, called from `cli`), so it never runs
  with a null binary. The binary is the first existing `GIT_LOCATIONS` entry from `route-implementer.mjs`, which is the
  convention the operator chose (option a). The header (:24-28) now names the amendment windows. This change does not
  alter any output.
- **Boundary probe.** In a disposable worktree (removed afterwards, nothing committed) I reverted only the `show` call
  at :217 to a bare `'git'`. The OP-01 test failed with "the planted git answered an amendment-window show", and the
  tripwire case failed too. The red log shows the same for the `log` call (`red-fix-3.log`:4150, :4172). The two tests
  therefore guard both calls on their own.
- **Tripwire requirement.** `profile-scorecard.test.mjs:51-65` puts a logging `git` (which then runs the fixed-location
  git) and a `gh` that exits 1 first on PATH for every child process: `card` (:185), `cliWith` (:193) and
  `inModule` (:199). The fixtures' own `git()` helper runs `REAL_GIT` (:66). `card` refuses `refresh` (:184), and
  `cliWith` refuses `refresh` without a `ghBin` key (:191). The last case (:751) runs `measure`, `generate`, `check`,
  and `refresh` with a stub and with null, then asserts that the tripwire log is empty. That log is shared by every
  case in the file, and `node:test` runs the cases of one file in order, so the assertion covers the earlier cases too.
  The two phase 7 planted-binary cases now put their planted binary in front of the tripwire (:676, :695). That keeps
  them as strict as before. I found no other bare `git` or `gh` run in this test file.
- **Security lens.** No new input, shell, network or write path. The fixed binaries cannot be shadowed through PATH.
  The `gh` slug and argv are unchanged.
- **Scope.** Since round 3 the phase changed only `profile-scorecard.mjs`, its test file and this phase's review
  evidence, all inside the phase's paths. `sync-check` reports the installed copies in sync.

## Test quality

- The two new tests failed at red for the right reason: the planted or tripwire git logged the amendment-window
  `log --first-parent` calls (`red-fix-3.log`:4150, :4172). That is the missing behaviour, not a setup error.
- `git diff 7acebb2..HEAD -- tooling/speckit/test/` is empty: no test was changed after its red commit.
- Both tests assert observable behaviour: the same scorecard bytes, the presence of the windows section, and the
  content of the call logs. There is no skip, no `only`, and no conditional assertion. The `existsSync(log)` guard
  (:745) treats a missing log as no calls. That is the passing case, and the paired byte-equality assertion still runs.

## Checks run

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 8` | `36adf97` | `fail` (R4-01: environment, both problems accepted in `approvals.md:12-13`) |
| `node --test tooling/speckit/test/profile-scorecard.test.mjs tooling/speckit/test/guard-rails.test.mjs` | `36adf97` | pass, 41/41 |
| `npm run test:scripts` | `36adf97` | pass, 913/913 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | `36adf97` | pass, in sync, 0 findings |
| `npm run lint` (eslint, `--max-warnings 0`) | `36adf97` | pass |
| `cargo fmt --all --check` | `36adf97` | pass |
| `cargo clippy --workspace --all-targets -- -D warnings` | `36adf97` | pass |
| `cargo test` (inside `tdd-check.sh`, check worktree) | `36adf97` | pass (`check-head.log`:5746) |
| Boundary probe: `show` call reverted in a scratch worktree | `36adf97` plus probe | the OP-01 and tripwire tests fail as expected |
| SonarCloud quality gate on PR #96 | - | not run: not reachable from this review (R4-04) |

## Earlier findings

- **Round 3 OP-01** (S4036, `profile-scorecard.mjs:197, :201`, now :213, :217): resolved. Both calls run `bins.git`
  (`9a7c107`). The behavioural fix came with a red test: `red-commits` has `fix-3 7acebb2`, and its red run exits 1
  with the right failures.
