# Phase 1, review round 1: fixes

Tested candidate: `9e40f08bcd72c2a221de67d8a15f537a37c6b68a`. Red commit for the behaviour defect: `b318715`
(`fix-1`, recorded by `red.sh 1 fix-1`, log `red-fix-1.log`: the five merge tests fail on their assertions, with
exit 0 where a refusal was expected, or with a message that does not name the merge commit).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `refuses a receipt changed inside a merge commit`, `refuses a receipt added inside a merge commit with another file`, `refuses a receipt deleted inside a merge commit`, `refuses a decision record added inside a merge commit with another file`, `refuses a decision record added alone inside a merge commit, even under the gate subject` (all red at `b318715`); guard `a merge that does not touch receipts or decision records keeps a receipt valid` | `tooling/speckit/bin/architecture-evidence.mjs` `history()`: `git log --full-history --diff-merges=first-parent`, and a merge commit that adds, changes or deletes a receipt or decision record against its first parent is refused ("was added/changed/deleted by merge commit ...; receipts and decision records are committed alone, never in a merge"). A merge of `origin/main` that does not touch these paths still passes. |
| R1-02 | deferred: environmental, not a code change in this phase. The tdd-check worktree has no `node_modules` (#63), so `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail there, as on the phase base. The orchestrator routes the acceptance of this gap to the operator. | none (not behavioural for this phase) | `reviews/phase-1/tdd-check.json` (written by the orchestrator, not the implementer) |
| R1-03 | fixed | none (task bookkeeping) | `specs/012-port-architect-andy/tasks.md` T005 ticked: `package.json` `test:scripts` lists the test file, and `npm run test:scripts` (359/359) and the file (64/64) are green. The task now says that the orchestrator runs `tdd-check.sh 1` at flow step 4.2. |
| R1-04 | fixed | none (hardening note; the redaction tests cover the path) | `architecture-evidence.mjs`: `bash` for the redaction check comes from fixed system locations, as git does. |
| R1-05 | deferred: note, optional; a dangling topic `finding` reference and an execution `base` are not FR-007 refusal cases, and the fix changes only what the blocking findings require. | none | none |
| R1-06 | deferred: note for the operator; the four `private-repo-ref` findings predate the phase and are accepted by plan.md:61 and D11. | none | none |
| R1-07 | fixed | none (comment wording) | `architecture-evidence.mjs` header: "the source" is defined once as the source file and its feature at 53196e3f; no bare "161's". |

## Checks run at the candidate

| Command | Result |
|---|---|
| `node --test tooling/speckit/test/architecture-evidence.test.mjs` | pass, 64/64 |
| `npm run test:scripts` | pass, 359/359 |
| `npx eslint --max-warnings 0` on the changed validator and test file | pass |
| `npm run hygiene` | sync-check passes; exit 1 with the same 4 accepted `private-repo-ref` findings (R1-06), none new |
| `bash tooling/speckit/bin/story-test.sh` (main checkout) | exit 1, outside this phase's files only: `scripts/contract/{check,cli,update}.test.mjs` (the implementer's sandbox runs as an account whose name appears in a UI fixture, the C6 username rule) and `crates/kitty-stub/tests/openapi.rs` (3 tests). The phase touches neither; every architecture-evidence test passes. |
