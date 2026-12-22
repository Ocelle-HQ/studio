---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: fb5a5b9648ce531264e1e442f647d7c50fd91b25
head: 829c48d7caa1d4d826809cba5f4c8b004712b361
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 2

The code of this phase has no blocking finding. The verdict is `changes_requested` only because the automatic
red/green check is still `fail` for the three hygiene tests that fail in the check worktree and at base alike (R1-02).
The operator accepted that gap in writing (`approvals.md`, row `tdd-gap-phase-1 accept`, 2026-12-21T23:54:38Z, at
`bec9864`, whose code is the code at the candidate: the commits after it change only `approvals.md` and evidence).
I record the result as it is. The review rule and `verdict.sh` do not allow an approval with `tdd_check: fail`, and
an accepted gap does not turn a failing check into a pass. So nothing is left for the implementer to change. The
phase is ready for the operator's decision to accept it without approval (constitution IX).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | note | specs/001-stack-specialist-implementers/reviews/phase-1/tdd-check.json | `tdd-check.sh 1`, re-run on the candidate `829c48d`, gives `status: fail`, "tests fail at HEAD (exit 1)". In `check-head.log` the failures are exactly `scripts/hygiene/cargo-pins.test.mjs` test 9 (line 405), `operator-id.test.mjs` test 6 (line 647) and `rust-toolchain.test.mjs` test 5 (line 916). They fail the same way at base (`check-final-tests-on-base.log`, same lines), and they pass in the main checkout with dependencies installed (41/41). Every test of this phase passes at HEAD in the check worktree. The operator has accepted this gap in writing (`tdd-gap-phase-1 accept`), so it is not a blocking finding. It still prevents an `approved` verdict. | None for the implementer. The operator decides whether to accept the phase without approval. The environment fix is tracked outside this feature, as the operator's note says. |
| R2-02 | note | tooling/speckit/test/phase-paths.test.mjs:114-116 | The round's own red test changed after its red commit `5db6164`. The positive case `at apps/x/.` became `at apps/x/;`. The original case expected `apps/x/.` to come back as `apps/x/`, which contradicts R1-01: a `.` right after a `/` is a `.` segment, and the fix must refuse it. The commit and `round-1-fixes.md` give the reason, every refusal case is unchanged, and the stripping assertion is kept with another punctuation mark. This is a correction, not a loosening. | None. |
| R2-03 | note | tooling/speckit/bin/lib/phase-paths.mjs:59-66 | Because a last segment made only of dots is kept, prose ending in an ellipsis (`in crates/...` or `in crates/...)`) yields the phase path `crates/...`. Normalisation accepts it, since `...` is a literal name and not a parent reference, so it matches `crates/**`. This is no `..` bypass, because the path stays inside the directory the writer named. A task line with that prose would count as a `crates/` path, though. | None required now. Revisit if routing results show prose ellipses. |

## Contract fidelity

- **Tasks:** T001-T005 of `## Phase 1:` are ticked (`tasks.md`) and present. Since base, the diff touches only the
  five planned files (`package.json`, `routing.json`, `root-files.json`, `lib/phase-paths.mjs`,
  `test/phase-paths.test.mjs`) and the phase's own records (`tasks.md` ticks, `approvals.md`, `reviews/phase-1/`).
  `route-implementer.mjs` is unchanged, so the checkpoint "output unchanged" holds.
- **routing.json** is exactly `{default: implementer-ivan, implementers: [implementer-ivan], specialists: []}`, per
  `contracts/routing-config.md`. **root-files.json** holds the five required names, and `loadRootFiles` is still its
  only reader and enforces its validity.
- **FR-003 `..` and normalisation refusal (the R1-01 fix):** `stripTrailing`
  (`tooling/speckit/bin/lib/phase-paths.mjs:59-66`) now strips `,.;:)` one character at a time and stops before a dot
  of a last segment that is only dots. `normalisePath` therefore sees the segment as written. I probed the boundary
  with my own cases in a scratch script outside the repository, not committed, against `829c48d`. All of these are
  refused and name the token: `` `crates/..` ``, `` `crates/..,` ``, `` `crates/..:.` ``, `` `crates/..).` ``,
  `` `crates/x/..))` ``, `` `crates/x/..;` ``, `in crates/..`, `in crates/x/.`, `` `specs/..` ``,
  `` `specs/../crates/a` ``, `` `ops/..` ``, `in ops/..;`, `` `crates/.` ``, `` `./crates` `` and
  `` `crates//a` ``. Real names keep their sentence punctuation stripped: `in crates/a.rs.` gives `crates/a.rs`,
  `` `Cargo.toml.` `` gives `Cargo.toml`, and `in crates/x/:` gives `crates/x/`. Bare `.` and `..`, and a backticked
  span with a space, are not path tokens under FR-003's definition (no `/`, not a root file, or a space), so they
  are dropped and not refused. That matches the requirement as written. The rule the code enforces is now FR-003's
  rule.
- **R1-03 fix:** the `loadRootFiles` read error now names the file repository-relative, or by its name alone outside
  the repository, and gives the error code. A probe with a path outside the repository gives
  `root-files.json: cannot read root-files.json: ENOENT`, with no absolute path.
- **Security lens:** no new dependency (Node built-ins only), no workflow, permission or trigger change, no secret.
  `git` runs through `execFileSync` with fixed arguments and no shell. The refusal bypass of round 1 is closed, and
  no path reaches a message with an absolute prefix.
- **Docs-hygiene lens:** the code, the tests, the JSON and the committed logs (including the regenerated `check-*.log`)
  contain no absolute home, user or temporary paths (logs show `<tmp>`/`<repo>`), no private references, no personal
  data and no bare legacy issue numbers. Comments and `round-1-fixes.md` are plain and accurate.

## Test quality

- `tooling/speckit/test/phase-paths.test.mjs` now has 18 tests, each asserting observable behaviour, with no
  `skip`/`only`, no conditional assertions, no mocks and no snapshots.
- Phase red `6a1c66d` (`red-phase.log`): tests 1-15 fail because the module is missing, and test 16 fails on the
  missing `routing.json`. These are the right reasons.
- Fix red `5db6164` (`red-commits` label `fix-1`, `red-fix-1.log`): the R1-01 test fails with
  "Missing expected exception: crates/.." (line 1452), and the R1-03 test fails because the message holds the
  temporary path (lines 1461-1471). Both are the right reasons, and `check-red-fix-1.log` confirms them.
- After the red commits: `git diff 6a1c66d..5db6164 -- tooling/speckit/test` only adds the two fix tests.
  `git diff 5db6164..HEAD -- tooling/speckit/test` changes only the positive case covered in R2-02. No test was
  weakened, skipped or deleted.
- `check-final-tests-on-base.log`: all 18 phase tests fail on base (lines 1410-1733), as they should.
- No `scaffold.sha`; not applicable.

## Checks run

| Check | Candidate SHA | Result |
|-------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run, because the recorded `head` was `738be30`, not HEAD) | 829c48d7caa1d4d826809cba5f4c8b004712b361 | fail: "tests fail at HEAD (exit 1)". The only failures are the three pre-existing hygiene tests in the check worktree (R2-01, operator-accepted). Both red commits exit 1; final tests on base exit 1; cargo tests pass in `check-head.log` |
| `node --test tooling/speckit/test/phase-paths.test.mjs` | 829c48d7caa1d4d826809cba5f4c8b004712b361 | pass, 18/18 |
| `npm run test:scripts` | 829c48d7caa1d4d826809cba5f4c8b004712b361 | pass, 315/315, 0 skipped |
| `node --test scripts/hygiene/cargo-pins.test.mjs scripts/hygiene/operator-id.test.mjs scripts/hygiene/rust-toolchain.test.mjs` (main checkout, dependencies installed) | 829c48d7caa1d4d826809cba5f4c8b004712b361 | pass, 41/41 |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 829c48d7caa1d4d826809cba5f4c8b004712b361 | pass, 0 findings |
| `npx eslint tooling/speckit/bin/lib/phase-paths.mjs tooling/speckit/test/phase-paths.test.mjs` | 829c48d7caa1d4d826809cba5f4c8b004712b361 | pass, no output |
| Boundary probe of `extractPaths`/`loadRootFiles` with my own cases (scratch script outside the repository, not committed) | 829c48d7caa1d4d826809cba5f4c8b004712b361 | as expected; see Contract fidelity and R2-03 |
| `cargo fmt --check`, `cargo clippy -- -D warnings` | - | not run: no Rust file changed in this phase (`cargo test` ran inside tdd-check and passed) |

## Earlier findings

- **R1-01 (blocking): resolved.** `stripTrailing` keeps a last segment that is only dots
  (`tooling/speckit/bin/lib/phase-paths.mjs:59-66`). The red test from round 1 is in `5db6164`, and my own boundary
  cases above are all refused.
- **R1-02 (blocking): not resolved in the code, but accepted by the operator.** The check still fails for the same
  three environmental tests. The operator accepted the gap in writing (`tdd-gap-phase-1 accept`). It is carried
  forward as the note R2-01 and is the only reason this round is not `approved`.
- R1-03 (note): fixed, with a red test (`5db6164`). R1-04 and R1-05 (notes): deferred as allowed.
