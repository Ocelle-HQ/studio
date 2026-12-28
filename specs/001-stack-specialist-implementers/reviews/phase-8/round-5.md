---
phase: 8
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: f07c75a86a08c60c1b75033f5c36ebdcf0fbf520
head: 8da5ea8bdeb6c57f8cfb729dfd9fed80e879a3ed
tdd_check: fail
lenses: [security, docs-hygiene, rust-host]
---

# Phase 8 review, round 5

This round reviews the fixes for round 4. It covers fix commit `054d542`, the fix note `b08a464` and the evidence
commit `8da5ea8`. The candidate is `8da5ea8`. Its code is the code of `054d542`: `b08a464` and `8da5ea8` change only
files under `reviews/phase-8/` (`git diff --stat 054d542 HEAD`). Since round 4 (`477aef7`), the only code changes are
two one-line rewrites, at `profile-scorecard.mjs:608` and `landing-record.mjs:40`.

R4-02 is resolved as the fix note says. There is no blocking finding in the code. The verdict is still
`changes_requested`, because the automatic red/green check is `fail` (R5-01). Both of its problems come from the
environment, they are the same as in round 4, and the operator has accepted both in writing. Under the review rules a
`fail` check cannot be approved, so whether those acceptances cover this round is the operator's call at the
escalation gate.

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 8` (exit 0): class `governance-security`, areas
`security` and `docs-hygiene`, `stack_lenses: [rust-host]`, `dropped_areas: []`. `rust-host` applies because the `main`
merges bring `Cargo.toml` into `git diff <base>..HEAD`. The phase's own commits change no Rust file.
`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`, so this round binds no Architect
Andy receipt. Plan decision I1 still holds: the branch has no `docs/governance/` directory. No scorecard or snapshot
was created, and I did not run the scorecard against the repository's records.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R5-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-8/tdd-check.json | The committed file had `head` `b08a464`, not HEAD. I re-ran `tdd-check.sh 8` on `8da5ea8`. It returns `status: fail` with the same two problems as round 4. Problem 1 is "tests fail at HEAD (exit 1)". The only failures in `check-head.log` are `cargo-pins.test.mjs` (line 454), `operator-id.test.mjs` (line 766) and `rust-toolchain.test.mjs` (line 1035). These are the `yaml`-dependent hygiene tests. The check worktree has no npm dependencies, so its `yaml` suites are skipped (lines 2-7). In the main checkout, `npm run test:scripts` passes 913/913 on the same candidate. Problem 2 is "final tests on base: unusable red evidence (exit 2)". Test files that came in through the `main` merges import modules that do not exist at base (`check-final-tests-on-base.log`:1519, `scripts/supply-chain/check.mjs`). All three red commits exit 1 (`phase`, `fix-1`, `fix-3`). `cargo test` passes in the check worktree (`check-head.log`:5733-5745). The operator has accepted the first gap (`approvals.md`, row `tdd-gap-phases-2-8`) and the second (`approvals.md`, row `tdd-gap-merge-artifact-landing`). | No code change. The operator decides at the escalation gate whether the recorded acceptances cover this round. The environment fix is mission 014 phase 1 (#63). |
| R5-02 | note | scope | security | tooling/speckit/bin/landing-record.mjs:40 | `054d542` changes `landing-record.mjs`, which is not in this phase's `route.json` paths (it is phase 7's file). The change is the one that R4-02's required change asked the orchestrator to make. The commit message and the fix note both give the reason. It is in this phase's `git diff <base>..HEAD` already (phase 7 merge history), and `review-plan.mjs phase 8` lists the file. | None. Recorded so the scope check's view matches the reason. |
| R5-03 | note | other | security | tooling/speckit/bin/route-implementer.mjs:115 | The third copy of the S7727 pattern, `GIT_LOCATIONS.map(dirname)`, is still at `route-implementer.mjs:115`. That file is phase 2's and is not in phase 8's change. It is phase 2's OP-01 (`reviews/phase-2/round-3.md:32`), and the fix note leaves it there on purpose. Until it is fixed, SonarCloud's Reliability rating on PR #96 stays red for that issue. | Orchestrator: resolve it under phase 2's OP-01 before landing. |
| R5-04 | note | test-quality | security | tooling/speckit/test/guard-rails.test.mjs:215 | Carried from R4-03 (deferred by the fix note). The guard-rails test still runs `spawnSync('git', ...)` through PATH. It never runs the scorecard script. | Optional, as in R4-03. |
| R5-05 | note | security | security | tooling/speckit/bin/profile-scorecard.mjs:608; tooling/speckit/bin/landing-record.mjs:40 | Carried from R4-04. I could not check SonarCloud's quality gate on PR #96 from this review. The two `.map(dirname)` sites in this phase's routed and fixed files are gone. I searched every `.mjs`/`.js` file changed since base for a bare function reference passed to an array method. The remaining hits in phase 8's files are `v.map(sorted)` (`profile-scorecard.mjs:64`, `landing-record.mjs:53`). These are local one-parameter functions. They were present on `99d2371`, where SonarCloud's issue list (`reviews/landing/round-1.md:129`) reports no S7727 for them. | None for this phase. Confirm the SonarCloud gate on the PR at landing. |
| R5-06 | note | docs-hygiene | docs-hygiene | docs/development-workflow.md:236-238; specs/001-stack-specialist-implementers/contracts/scorecard-cli.md:41 | Carried from R4-05 (deferred to the planner by the fix note). | Optional, as in R4-05. |

## Contract fidelity

- **R4-02 (S7727).** `profile-scorecard.mjs:608` and `landing-record.mjs:40` now build the refusal list with
  `GIT_LOCATIONS.map((p) => dirname(p))`. The diff from `477aef7` to HEAD changes exactly those two lines and no other
  code. The rewrite is behaviour-neutral. I evaluated both expressions against the real `GIT_LOCATIONS`, and they
  give the same string (`/usr/bin, /usr/local/bin, /opt/homebrew/bin, /bin`). The exact refusal text is pinned by
  `profile-scorecard.test.mjs:689` and `landing-record.test.mjs:402`, and both pass on the candidate. The refusal still
  happens before any git run, and `bins.git` / `gitBin` handling is unchanged. A red test is not required for a change
  no test can observe, and `red-commits` has no `fix-4` entry, which is consistent with that.
- **Security lens.** No new input, shell, network or write path. The fixed-location git and gh rules from round 4 are
  unchanged.
- **Docs-hygiene lens.** No document changed except this phase's review evidence. `npm run hygiene` reports 0
  findings, and the installed copies are in sync.
- **Scope.** Apart from the evidence under `reviews/phase-8/`, the code change touches only `profile-scorecard.mjs`
  (routed) and `landing-record.mjs` (R5-02).

## Test quality

- No test was added or changed this round. `git diff 7acebb2..HEAD -- tooling/speckit/test/ scripts/` is empty, so no
  test was weakened after its latest red commit.
- The earlier red runs still exit 1 with assertion failures: `phase` `f3b3c2f`, `fix-1` `5e7340c`, `fix-3` `7acebb2`
  (`tdd-check.json`).
- All seven tasks of `## Phase 8:` in `tasks.md` are ticked. This round did not change their work.

## Checks run

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 8` | `8da5ea8` | `fail` (R5-01: both problems come from the environment and are accepted in `approvals.md`) |
| `node --test tooling/speckit/test/profile-scorecard.test.mjs tooling/speckit/test/landing-record.test.mjs tooling/speckit/test/guard-rails.test.mjs` | `8da5ea8` | pass, 57/57 |
| `npm run test:scripts` | `8da5ea8` | pass, 913/913 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | `8da5ea8` | pass, in sync, 0 findings |
| `npm run lint` (eslint, `--max-warnings 0`) | `8da5ea8` | pass |
| `cargo fmt --all --check` | `8da5ea8` | pass |
| `cargo clippy --workspace --all-targets -- -D warnings` | `8da5ea8` | pass |
| `cargo test` (inside `tdd-check.sh`, check worktree) | `8da5ea8` | pass (`check-head.log`:5733-5745) |
| Old and new refusal-list expressions evaluated against `GIT_LOCATIONS` | `8da5ea8` | identical output |
| SonarCloud quality gate on PR #96 | - | not run: not reachable from this review (R5-05) |

## Earlier findings

- **R4-01** (red/green check `fail`, environment): not resolved. It cannot be resolved by a code change. It carries
  forward as R5-01, with the same two problems and the same operator acceptances.
- **R4-02** (S7727, `profile-scorecard.mjs:608`): resolved by `054d542`, which writes `.map((p) => dirname(p))`. The
  same rewrite was applied at `landing-record.mjs:40`, as R4-02 asked the orchestrator to do. `route-implementer.mjs:115`
  remains for phase 2 (R5-03). No red test was needed for this behaviour-neutral change, as R4-02 itself stated.
