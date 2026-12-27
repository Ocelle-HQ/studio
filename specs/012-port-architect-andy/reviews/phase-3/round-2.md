---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: e76f4886df3598f3273b7b39995b41ccc7786b8e
head: 2e3b9b35f9a700f37eb1c1a190f2ed0ce378ca06
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 3 review, round 2

This round reviews the round-1 fixes of phase 3 of `specs/012-port-architect-andy`. The class is
`governance-security`, and `review-plan.mjs current` gives the lenses `security` and `docs-hygiene`. The base is
`e76f488`. The fix red commit is `db4afed` (`fix-1` in `red-commits`), the candidate is `2e3b9b3`, and the fix note is
`ba50f50`. HEAD is `93b2e02` (`chore(phase-3): red/green check after round 1 fixes`). `git diff --name-only 2e3b9b3
93b2e02` lists only evidence and flow files under `reviews/phase-3/` (`tdd-check.json`, the `check-*.log` and
`red-fix-1.log` files, `red-commits` and `round-1-fixes.md`). `tdd-check.json` records `head` `ba50f50`, which has the
same code as HEAD. As in round 1, I did not rerun `tdd-check.sh`, because a rerun would only rewrite its own evidence
for identical code.

`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}` (D1 legacy rule: 012 implements
Andy and is not reviewed by him). This round binds no receipt.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | specs/012-port-architect-andy/reviews/phase-3/tdd-check.json | R1-01 is still open. The rerun gives `status: fail` with `head_exit 1`, `final_tests_on_base_exit 1` and both red exits 1. At HEAD the only failures are `scripts/hygiene/cargo-pins.test.mjs` test 9 (check-head.log:405) and `scripts/hygiene/rust-toolchain.test.mjs` test 5 (check-head.log:801). They are the #63 worktree gap: there is no `node_modules`, so `check-hygiene.mjs` cannot import `yaml`. The same two tests fail at the same lines in `check-red-fix-1.log` and `check-final-tests-on-base.log`. In the main checkout they pass (27/27 at the candidate). `reviews/phase-3/` has no `operator-accepted.md`, and `approvals.md` has no phase-3 acceptance. The gap comes from the environment, but no one has accepted it in writing for this phase. | Either the operator accepts the environmental TDD gap for phase 3 in writing at the phase gate, as for phases 1 and 2, or the check is rerun once the #63 fix is on this branch and records `pass`. |
| R2-02 | note | specs/012-port-architect-andy/reviews/phase-3/round-1.md:90 | New hygiene finding (`private-repo-ref`). It is my own round-1 text: the security-lens paragraph names the operator id while it reports where that id occurs. The file is one of this feature's Markdown flow records, so the finding fits the wording of SC-004 and the spec's assumptions: these findings are expected until triage 011 is on main. It is outside the narrower list in plan D11 and quickstart.md, which name only `approvals.md` and decision records. The id also served no purpose in a review. Review rounds are append-only evidence, and the scripts fail when one changes, so the line cannot be reworded. Like the other seven, it blocks landing until triage 011 is on main. The implementer did not cause it. This round does not repeat the id. | None for the implementer. Reviewers name the operator id by role, never by value. |
| R2-03 | note | tooling/speckit/bin/record-gate.sh:18-19, :65 | The `architecture` mode now refuses when any receipt or decision record of the feature breaks D3, not only receipt K. This matches the validator, which runs `history()` in every mode, and it fails closed. The header comment still lists only "a receipt K that is missing, uncommitted or invalid". The inline comment at :50-54 does state the history check. | Optional: name the feature-wide history refusal in the header the next time the file is touched. |

## Contract fidelity

- **R1-02 fix (plan D11, D3).** `architecture-evidence.mjs:253` exports `architectureCommittedReceipt(root, feature,
  file)`. It builds `git` from the fixed system locations (`gitIn`, :243), runs the validator's own `history(git,
  feature)`, then runs `committedReceipt()`, which checks for a regular non-symlink file, bytes equal to the committed
  bytes, a redaction fixpoint through `BASH` from fixed locations, and no `human:`. `record-gate.sh:65` calls it
  before the format, pin, decision and undecided-operator checks, inside the `checked=$(…) || exit 2` substitution.
  Nothing is written or committed before that substitution returns. The feature path passed in is `$fd`, which has
  already passed the `^(specs|ops)/NNN-…$` and directory checks. The D3 rules stay in one place.
- **Refusals write and commit nothing.** The two new tests (architecture-gates.test.mjs:464, :473, through
  `refusedByHistory` at :450) assert exit 2, the history message on stderr, no operator id on stdout, an unchanged
  HEAD, no decision record and a clean tree. In my own probes (disposable worktree, removed afterwards) the
  `architecture` mode refused with exit 2 three times: when another receipt of the feature was deleted by a later
  commit, when an untracked decision record of another stage was present, and when receipt K was replaced by a
  symlink to identical bytes. Each time HEAD was unchanged and no record was written. A valid receipt is still
  recorded: one commit that touches only the decision record, under `docs(gate): architecture execution 1 by the
  operator`, and `execution-status` then reports `ready: true` with the id `overruled`.
- **`cli()` and the other modes.** The only change in `cli()` replaces the inline `git` closure with
  `gitIn(root)` (:274). The executable, cwd, encoding, stdio and maxBuffer are identical, and `check(GIT, …)` still runs
  first at the top of `cli()`. `gitIn` repeats the `GIT` check, which does nothing more on this path. Importing the
  module still runs nothing, because the CLI entry stays behind the `process.argv[1]` guard. Every earlier mode test
  passes unchanged (160/160). The `tasks` gate path and the non-architecture gates of `record-gate.sh` are unchanged
  by the diff.
- **R1-08 (security lens).** For receipt K, record-gate's inline `execFileSync("git", …)` and `spawnSync("bash", …)`
  from `PATH` are gone. Those checks now run in the validator with fixed `GIT` and `BASH`. The rest of
  `record-gate.sh` still runs `git` from `PATH`, as before the phase. Every call asks the human (`settings.json`).
- **Scope.** The fix touches only `architecture-evidence.mjs`, `record-gate.sh` and the test file, plus this phase's
  review evidence. `tasks.md` is unchanged since round 1, and T019 to T033, T042 and T043 stay ticked.

**Security lens.** No secret, dependency, workflow, CI or permission change in the fix. The new export is read-only
and fails closed. The refusal message forwards the first line of the validator's message, which holds only
repository-relative paths and short SHAs. **Docs-hygiene lens.** The fix's code, comments, tests, fix note and logs
contain no home, temporary or sandbox path (the logs use `<tmp>`), no operator id and no private reference. The tests
use the synthetic `fixture-operator`. The one new hygiene finding is R2-02.

## Test quality

- **Red reason.** Both `fix-1` tests failed at `db4afed` on missing behaviour. The log shows `expected exit 2, got 0`,
  with record-gate printing the decision JSON: red-fix-1.log:1800 and check-red-fix-1.log:1793, :1821. That is not a
  setup error. Each test first asserts that the validator itself refuses the fixture, so the fixture is the intended
  invalid state.
- **Weakening.** `git diff db4afed 2e3b9b3` touches no test file. `git diff 8c40395 db4afed` only adds the 32 test
  lines. Nothing was skipped, loosened or removed.
- **Assertions.** The tests assert exit code, message, stdout, HEAD, the file and a clean tree. They contain no
  conditional assertion or swallowed error.
- **Coverage.** Round 1 asked for two cases: not added alone, and changed after commit. Both are present. Deletion
  and an untracked record run the same `history()` path, and my probes confirmed them. They are not separate tests.
  That is acceptable because the validator's own suite covers those rules.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (committed evidence from `93b2e02`; not rerun, see intro) | 2e3b9b35f9a700f37eb1c1a190f2ed0ce378ca06 (via `ba50f50`, same code) | fail. `head_exit 1`, `final_tests_on_base_exit 1`, red exits 1. The only HEAD failures are environmental (R2-01). |
| `node --test tooling/speckit/test/*.test.mjs` | 93b2e02 (same code as 2e3b9b3) | pass, 160/160, 0 skipped |
| `npm run test:scripts` (main checkout) | 93b2e02 (same code as 2e3b9b3) | pass, 421/421, 0 skipped |
| `node --test scripts/hygiene/cargo-pins.test.mjs scripts/hygiene/rust-toolchain.test.mjs` (main checkout, `node_modules` installed) | 93b2e02 (same code as 2e3b9b3) | pass, 27/27 |
| `node tooling/speckit/bin/sync-check.mjs` | 93b2e02 (same code as 2e3b9b3) | pass, exit 0 |
| `npx eslint --max-warnings 0 tooling/speckit/bin/architecture-evidence.mjs tooling/speckit/test/architecture-gates.test.mjs` | 93b2e02 (same code as 2e3b9b3) | pass, exit 0 |
| `bash -n tooling/speckit/bin/record-gate.sh` | 93b2e02 (same code as 2e3b9b3) | pass |
| `npm run hygiene` | 93b2e02 (same code as 2e3b9b3) | exit 1, with 8 `private-repo-ref` findings, all on the operator id in Markdown flow records: `approvals.md:7-10`, phase-1 and phase-2 `operator-accepted.md:5`, triage line 13, and `reviews/phase-3/round-1.md:90` (R2-02). The fix itself adds none. |
| Reviewer probes (disposable worktree at HEAD with four extra cases, run with `--test-name-pattern`, removed afterwards; nothing committed) | 93b2e02 (same code as 2e3b9b3) | 4/4 behaved as the contract says: a deleted other receipt, an untracked record and a symlinked K are each refused with nothing written, and a valid receipt is still recorded alone and read back. |
| `shellcheck` on `record-gate.sh` | — | not run: `shellcheck` is not installed in this environment |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | — | not run: the phase changes no Rust |

## Earlier findings

- **R1-01 (blocking): not resolved.** No code change was expected. The fix note defers it to the operator. The rerun
  still fails only on the #63 tests, and no phase-3 acceptance exists. It is carried forward as R2-01.
- **R1-02 (blocking): resolved.** `record-gate.sh:65` now calls the validator's `history()` and `committedReceipt()`
  through `architectureCommittedReceipt` before anything is written. The fix came test-first: red `db4afed` is
  `fix-1` in `red-commits`, and both tests failed at red for the right reason. Both pass at the candidate, and my
  probes found no bypass.
- R1-03 to R1-07 (notes): left as they were, which those rows allowed. R1-08 (note): addressed through the R1-02
  change, as described under Contract fidelity.
