# Phase 1, review round 2: fixes

Tested candidate: `2e6ba0cf84ce33c431ee19356f844cef0338a75c`. Red commit for the behaviour defect: `af64442`
(`fix-2`, recorded by `red.sh 1 fix-2`, log `red-fix-2.log`). In that log, the three probe tests fail on their
assertions: each got exit 0 with `ready:true`, where a refusal naming the merge commit was expected. The guard test
passes. The only other failures in the log are `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5, which come
from the environment (#63, R2-02).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | fixed | `refuses a merge -s ours that drops the other parent's blocking receipt` (probe A), `refuses a merge whose conflict is resolved with --ours, dropping the other parent's operator-routed receipt` (probe B), `refuses a merge -s ours that drops the other parent's decision record`. All three are red at `af64442`. The guard `a merge of a main that lacks the feature's receipts keeps a receipt valid` passes before and after the fix. | `tooling/speckit/bin/architecture-evidence.mjs` `history()`: the `D` and `M` listings use `--diff-merges=separate`, so a merge is judged against every parent. A merge that keeps one parent's receipt or decision record and drops the other's now shows as changed (or deleted) against the dropped parent, and is refused ("was changed by merge commit ..."). The `A` listing still uses `--diff-merges=first-parent`. Against its second parent, a merge of `origin/main` into the feature branch adds the feature's own receipts, and that is the normal flow. The extra "more than one adding commit" refusal was not added, because `separate` closes all three probes alone and that refusal would be a branch no test could reach. |
| R2-02 | deferred: environmental, no code change in this phase (orchestrator fact). The tdd-check worktree has no `node_modules` (#63), so `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail there, and they also fail on the phase base. The written acceptance goes to the operator. | none (not behavioural for this phase) | `reviews/phase-1/tdd-check.json` (written by the orchestrator, not the implementer) |
| R2-03 | deferred: note. The refusal is kept as it was: a receipt that a `--no-ff` merge brings in from a side branch is still added against the first parent, and it is refused. The code comment in `history()` now says so. contracts/cli.md is not changed. | none | `architecture-evidence.mjs` `history()` comment |
| R2-04 | deferred: note for the operator at the phase gate (approved tasks.md T005 wording changed in round 1). | none | none |
| R2-05 | deferred: note for the operator. The 4 `private-repo-ref` hygiene findings existed before the phase and are accepted by plan.md:61 and D11. None is new. | none | none |

## Checks run at the candidate

| Command | Result |
|---|---|
| `node --test tooling/speckit/test/architecture-evidence.test.mjs` | pass, 68/68 |
| `npm run test:scripts` | pass, 363/363 |
| `npx eslint --max-warnings 0` on the validator and its test file | pass |
| `npm run hygiene` | sync-check passes. It reports the same 4 accepted `private-repo-ref` findings (R2-05), and none is new. |
