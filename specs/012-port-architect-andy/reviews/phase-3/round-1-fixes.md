# Phase 3, review round 1: fixes

Tested candidate: `2e3b9b35f9a700f37eb1c1a190f2ed0ce378ca06`. Red commit `db4afed` (`fix-1` in `red-commits`,
log `red-fix-1.log`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | deferred: environmental, no code change (orchestrator fact). The tdd-check worktree has no `node_modules` (#63), so `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail there because `scripts/check-hygiene.mjs` cannot import `yaml`. In the main checkout both pass. The written acceptance for phase 3 goes to the operator, as for phases 1 and 2 (`reviews/phase-{1,2}/operator-accepted.md`), or the check is rerun once the #63 fix is on this branch. | none (not behavioural for this phase) | `reviews/phase-3/tdd-check.json` (written by the orchestrator, not the implementer) |
| R1-02 | fixed | `db4afed`: `record-gate.sh architecture refuses a receipt that was not added alone` (phase receipt committed with another file) and `record-gate.sh architecture refuses a receipt changed after its commit` (execution receipt edited by a later commit). Each first asserts that the validator refuses the fixture, then that record-gate exits 2, names the history rule on stderr, and leaves HEAD, the tree and the decision record path untouched. At red both failed on `expected exit 2, got 0` (red-fix-1.log:1800, :1828): record-gate wrote and committed the record. | `tooling/speckit/bin/architecture-evidence.mjs` exports `architectureCommittedReceipt(root, feature, file)`, which runs the validator's own `history()` for the feature, then `committedReceipt()`. `tooling/speckit/bin/record-gate.sh` calls it before the format, pin and decision checks and before anything is written. The D3 rules stay in one place. |
| R1-03 | deferred: note, left alone as instructed. | none | none |
| R1-04 | deferred: note, no change required. | none | none |
| R1-05 | deferred: note, no change required. | none | none |
| R1-06 | deferred: note, left alone as instructed (pre-existing, outside this phase's tasks). | none | none |
| R1-07 | deferred: note, no change required. | none | none |
| R1-08 | fixed | none (no behaviour a test can observe without replacing system binaries; covered by the R1-02 tests running the same path) | Through the R1-02 change: the commit and redaction checks for receipt K now run in the validator with git and bash from its fixed system locations. Record-gate's inline copies that used `PATH` are removed. The rest of `record-gate.sh` still runs `git` from `PATH`, as before. |

## Checks run at the candidate

| Command | Result |
|---|---|
| `node --test tooling/speckit/test/*.test.mjs` | pass, 160/160, 0 skipped |
| `npm run test:scripts` | pass, 421/421, 0 skipped |
| `npx eslint --max-warnings 0 tooling/speckit/bin/architecture-evidence.mjs tooling/speckit/test/architecture-gates.test.mjs` | pass |
| `bash -n tooling/speckit/bin/record-gate.sh` | pass |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0 (no installed copies of the changed files; `install.sh` not needed) |
| `tooling/speckit/bin/scope-check.sh implement 8c40395` | ok, nothing outside |
| `npm run hygiene` | the 7 earlier `private-repo-ref` findings in flow records from before this phase, plus one in `reviews/phase-3/round-1.md:90` (the review record); none from this fix |
| `shellcheck` | not run: not installed in this environment |
| `tdd-check.sh 3` | not run by the implementer; the orchestrator runs it |
