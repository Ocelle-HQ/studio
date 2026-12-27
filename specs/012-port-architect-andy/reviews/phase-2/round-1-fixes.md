# Phase 2, review round 1: fixes

Tested candidate: `a07f3e2`. No red commit in this round: no blocking finding is a behaviour defect that a test can
express (see each row). The one test change (R1-06) makes two assertions stricter, and the automatic check proves
it against the code from before the phase.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | deferred: environmental, no code change in this phase (orchestrator fact). The tdd-check worktree has no `node_modules` (#63), so `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail there, as on the phase base, because `scripts/check-hygiene.mjs` cannot import `yaml`. In the main checkout both pass. The written acceptance for phase 2 goes to the operator, as for phase 1 (`reviews/phase-1/operator-accepted.md`), or the check is rerun once the #63 fix is on this branch. | none (not behavioural for this phase) | `reviews/phase-2/tdd-check.json` (written by the orchestrator, not the implementer) |
| R1-02 | fixed | none: a test is not feasible. The drift is one final newline between the committed copy and the render. `install.sh` needs `uvx` and the network to fetch Spec Kit, so a unit test cannot run the renderer, and `sync-check.mjs` compares `trimEnd()` bodies on purpose. Making it byte-exact would change sync-check's contract, which this finding does not ask for. The check here is the reinstall itself. | `.specify/extensions/squad/.specify-dev/agent-commands/claude/speckit-squad-lens/SKILL.md` re-rendered by `bash tooling/speckit/install.sh` (exit 0, that one file changed, committed as rendered). A second `install.sh` run at `a07f3e2` exits 0, leaves no diff, and its sync-check passes. |
| R1-03 | fixed | none (docs: a wrong path in the procedure text; no existing test checks the procedure's content) | `tooling/speckit/architecture-review.md:60` and `:87` now name `vendor/ocelle/VENDOR.json`, which exists. No other `vendor/VENDOR.json` reference is left outside review records. |
| R1-04 | deferred: note. The landing re-probe (plan D7, T036) picks up `specs/021-constitution-ii-spec-kit-reader` and any later plan approvals. | none | none |
| R1-05 | deferred: note. Phase 3 and 4 reviews check the text against what is built. | none | none |
| R1-06 | fixed | none (test strengthened in the fix commit) | `tooling/speckit/test/architecture-gates.test.mjs:124` matches "input.json does not list the architecture lens; this feature has Architect Andy", `:165` matches "input.json lists the architecture lens, but this feature has no Architect Andy". |
| R1-07 | deferred: note. The split predates the phase and fails closed. | none | none |

## Checks run at the candidate

| Command | Result |
|---|---|
| `bash tooling/speckit/install.sh` (twice: before and after the commit) | exit 0; the first run changed only the R1-02 file; the second left no diff; sync-check passes |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0 |
| `node --test tooling/speckit/test/{review-plan,architecture-gates,sync-check,architecture-evidence}.test.mjs` | pass, 110/110 |
| `npm run test:scripts` | pass, 384/384, 0 skipped |
| `npx eslint --max-warnings 0 tooling/speckit/test/architecture-gates.test.mjs` | pass |
| `npm run hygiene` | sync-check passes; the same 5 `private-repo-ref` findings in flow records from before this phase, none new |
| `tdd-check.sh 2` | not run by the implementer; the orchestrator runs it |
