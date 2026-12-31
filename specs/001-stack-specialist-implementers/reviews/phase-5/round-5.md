---
phase: 5
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: 96e0a02a7329acd47a77723e25d2562fc8ec07ae
head: 596cfca9618f07ef835c6e12d932811836facc95
tdd_check: fail
lenses: [security, docs-hygiene, rust-host, lit]
---

# Phase 5 review, round 5

This round reviews the fix for OP-01, the one blocking finding of the operator's landing round 4 (@eslint/js 10
`no-useless-assignment` at `tooling/speckit/test/verdict.test.mjs:72`). OP-01 is resolved. Commit `0a135e3` changes
one line and no behaviour. I found no blocking finding in the code.

The verdict is still `changes_requested` because the automatic red/green check is `fail`. The skill makes each
tdd-check problem a blocking finding, and `verdict.sh` rejects an approval with `tdd_check: fail`. Both problems are
the same environmental gaps as in round 3, and the operator has accepted both in writing:

- `approvals.md:12` (`tdd-gap-phases-2-8 accept`): the three hygiene tests that fail because the check worktree has
  no npm dependencies (`yaml`).
- `approvals.md:13` (`tdd-gap-merge-artifact-landing accept`): the base lane exits 2 on landing fixes after the
  `main` merges.

The implementer has nothing to change. The operator decides at the escalation gate.

The candidate is `596cfca`. Its code is the code of `0a135e3`: the commits after it (`e23d407`, `f7cb0eb`,
`596cfca`) change only `reviews/phase-1/` and `reviews/phase-5/` files (`git diff --stat e23d407..HEAD` lists only
review evidence and phase 1 round 6).

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 5` (exit 0): `[security, docs-hygiene,
rust-host, lit]`, class `governance-security`, `dropped_areas: []`. Since round 3 the list has gained `lit`. The `main`
merges bring `packages/mission-ui/package.json` into `git diff <base>..HEAD`. The phase's own commits change no Lit
file.

Architect Andy does not apply: `tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R5-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-5/tdd-check.json | The recorded `head` was `e23d407`, not HEAD, so I re-ran `tdd-check.sh 5` on `596cfca`. It gives `status: fail` with two problems. Problem 1: "tests fail at HEAD (exit 1)". The only failures in `check-head.log` are `cargo-pins.test.mjs` test 9 (line 454), `operator-id.test.mjs` test 6 (line 766) and `rust-toolchain.test.mjs` test 5 (line 1035). These are the same three hygiene tests as in rounds 1 and 3. The check worktree has no npm dependencies: suites are skipped as "needs npm install" (lines 1-16). In the main checkout `npm run test:scripts` passes 921/921. Problem 2: "final tests on base: unusable red evidence (exit 2)". In `check-final-tests-on-base.log`, test files that came in through the `main` merges fail at base, for example the locked-fetch cases (lines 348-531) and the entry-points guard (line 731). The phase red commit `ccaa559` still exits 1, and `cargo test` passes in the check worktree (`check-head.log`, last line `story-test: cargo: pass`). The operator has accepted the first gap (`approvals.md:12`) and the second (`approvals.md:13`). | No code change. The operator decides at the escalation gate whether the recorded acceptances cover this round. The environment fix is mission 014 phase 1 (#63). |
| R5-02 | note | other | rust-host | crates/kitty-stub/src/main.rs:33 | My first `cargo test --workspace` in the main checkout failed 3 tests in `kitty-stub/tests/openapi.rs` with `mission-status.routes.json: No such file or directory`. `WORKSPACE_FIXTURES` is fixed at compile time from `CARGO_MANIFEST_DIR`. The tdd-check worktree shares `target/` (its log shows `<repo>/target/debug/deps/openapi-e2b6ff28e1070eaa`), so the cached binary pointed at the removed worktree, and cargo did not rebuild it. After `cargo clean -p kitty-stub` the same command passes. This is not a phase 5 defect and does not block. | None for this phase. Worth a follow-up in the tdd-check tooling, for example a separate `CARGO_TARGET_DIR` for the worktree. |
| R5-03 | note | test-quality | docs-hygiene | specs/001-stack-specialist-implementers/reviews/phase-5/round-3.md | Round 3 says `git diff ccaa559..HEAD -- tooling/speckit/test/review-plan.test.mjs` is empty. It is not. The merge `99d2371` moved the phase 5 suite to `review-plan-phase.test.mjs`, and `review-plan.test.mjs` now holds main's suite. I compared `ccaa559:tooling/speckit/test/review-plan.test.mjs` with `HEAD:tooling/speckit/test/review-plan-phase.test.mjs`. The only changes are the `Run:` comment and one added `cpSync` of the squad scripts into the fixture. No assertion was removed or loosened. | None. Recorded so later rounds diff the moved file. |

## Contract fidelity

- **OP-01:** `0a135e3` changes `let out = null;` to `let out;` in `verdict()` (`tooling/speckit/test/verdict.test.mjs:72`).
  The `try` assigns `JSON.parse(r.stdout)` and the `catch` assigns `null`. Every path assigns `out` before the
  return, so the initial `null` was never read and the returned value is the same as before. The operator required
  no behaviour change, and the commit meets that. `npx eslint .` is clean on the candidate.
- **Scope:** the phase 5 change since round 4 is `0a135e3` (one line) plus the fix note `e23d407`. The other commits
  since `75beee0` are the phase 1 round 5 fix (`fcce7bc`, `95f7f6d`), the phase 2 acceptance (`043573a`), the shared
  red/green evidence (`f7cb0eb`) and phase 1 round 6 (`596cfca`). Those belong to their own phases. `sync-check`
  reports the installed copies in sync.
- **Tasks:** T027-T035 under `## Phase 5:` are all ticked, and their work is present, as rounds 1 and 3 confirmed.
  Nothing has changed since except this fix.
- **FR-012 / FR-013 / US4:** unchanged since round 1, which mapped them. `review-plan.mjs phase 5` still exits 0 with
  the lenses computed from the class, approved areas and stack paths.
- **Constitution:** VII: the fix note, the commit and the refreshed evidence hold no home, temporary or sandbox path.
  I grepped every file in `reviews/phase-5/` for `/home/`, `/tmp/` and `/root/`. The only hit is round 3's prose,
  which names the grep patterns. The logs show `<tmp>` and `<repo>`. VIII: the fix changes no behaviour, so no test
  could fail first. The fix note says so, and `red-commits` correctly has no `fix-4` entry. X: `0a135e3` and `e23d407`
  are signed off and have conventional subjects.
- **Lenses:** *security*: a test-helper initializer only, with no input, I/O, shell or gate change. *docs-hygiene*:
  `round-4-fixes.md` is plain and accurate. It names the tested candidate, the checks and the reason the red test was
  skipped, and cites the approval rows by id. *rust-host*: the phase touches no Rust file, and the workspace Rust checks
  pass (below). *lit*: the phase touches no `packages/mission-ui` file, so there is nothing to judge.

## Test quality

- The only test change since round 4 is the one-line initializer in `verdict.test.mjs`. It removes no assertion and
  the test still checks `r.status`, `r.out.ok` and `r.out.verdict`.
- `git diff 9bc137f..HEAD` on the two phase test files shows exactly two lines: this fix, and the same
  `let json = null;` to `let json;` edit in `review-plan.test.mjs:44` that `main` brought in with `ac0f419`. That file is
  main's suite.
- The moved phase suite `review-plan-phase.test.mjs` is unchanged in assertions since the red commit (R5-03).
- No `scaffold.sha`; none needed.

## Checks run

All checks on candidate `596cfca9618f07ef835c6e12d932811836facc95`. The only uncommitted files were the refreshed
tdd-check evidence under `reviews/phase-5/`.

- `.specify/extensions/story/scripts/tdd-check.sh 5`: `status: fail` (R5-01). The phase red commit exits 1, the base
  lane exits 2 and HEAD exits 1 in the check worktree.
- `node --test tooling/speckit/test/verdict.test.mjs tooling/speckit/test/review-plan-phase.test.mjs tooling/speckit/test/review-plan.test.mjs`:
  30/30 pass.
- `npm run test:scripts`: 921/921 pass, 0 skipped, 0 todo.
- `npm run hygiene`: 0 findings.
- `npx eslint .`: exit 0, no output.
- `node tooling/speckit/bin/sync-check.mjs`: in sync.
- `cargo fmt --all --check`: pass.
- `cargo clippy --workspace --all-targets -- -D warnings`: pass.
- `cargo test --workspace`: pass, all 27 result lines ok, after `cargo clean -p kitty-stub`. The first run failed 3
  `kitty-stub` openapi tests on a stale binary from the shared target directory (R5-02).
- SonarCloud / GitHub CI on the PR: not run. I cannot check them from here, and I touch no GitHub state.

## Earlier findings

- **OP-01** (round 4, blocking): resolved. `0a135e3` removes the useless `null` initializer at
  `tooling/speckit/test/verdict.test.mjs:72`. `npx eslint .` exits 0 on the candidate and the test passes 2/2. It is
  a lint-only fix, so a missing `fix-4` red commit is correct.
