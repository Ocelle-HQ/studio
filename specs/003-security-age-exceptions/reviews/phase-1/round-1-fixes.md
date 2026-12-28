# Phase 1, review round 1: fixes

Scope set by the operator (relayed by the orchestrator, operator choice (a) at the early phase-1 gate): fix only
notes R1-05 and R1-08, test-first; record blocking R1-01 to R1-04 as deferred; leave T019 open. This operator
decision overrides the procedure's rule that a blocking finding is never deferred.

Tested candidate: `d93a837` (fix commit). Red commit: `7a1b58e` (`fix-1` in `red-commits`, `red-fix-1.log`).

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| R1-01 | deferred: operator decision (a) at the phase-1 gate; tooling dependency, the base-import problem in `tdd-check.sh` is fixed by mission 011/014, not in this phase | none | none |
| R1-02 | deferred: operator decision (a) at the phase-1 gate; tooling dependency (yaml missing in the TDD runner's clean worktree, fixed by mission 011/014) and a known supervisor flake; no file of this phase involved | none | none |
| R1-03 | deferred: operator decision (a) at the phase-1 gate; depends on triage 011 landing on `main`; T019 stays open | none | none |
| R1-04 | deferred: operator decision (a) at the phase-1 gate; the hygiene proof leg depends on R1-03 (triage 011) and a full install | none | none |
| R1-05 | fixed: the ecosystem shape check uses `Object.hasOwn` on a string, so `constructor`, `toString`, `__proto__`, `hasOwnProperty` and `valueOf` are malformed, not "not affected" | `scripts/supply-chain/exceptions.test.mjs` "malformed: an ecosystem named after an Object.prototype property (review R1-05)", red at `7a1b58e` by assertion (`constructor`) | `scripts/supply-chain/exceptions.mjs:405` |
| R1-06 | deferred: note, tooling only (no change asked for this phase) | none | none |
| R1-07 | deferred: note, no change required | none | none |
| R1-08 | fixed: wording only, no red test (non-behavioural); T018 now says this phase added `scripts/supply-chain` to `test:scripts` | none | `specs/003-security-age-exceptions/tasks.md` T018 |
| R1-09 | deferred: note, for Phase 2 (online check of `published`) | none | none |

## Checks on `d93a837`

| Check | Result |
| --- | --- |
| `node --test scripts/supply-chain scripts/gate-proof/locked-fetch.test.mjs scripts/hygiene` | pass, 260/260 |
| `pnpm test:scripts` | pass, 397/397 |

The `red.sh 1 fix-1` run exited 1. Besides the new R1-05 test, its log also shows the two pre-existing yaml-dependent
hygiene failures of R1-02 (`cargo-pins`, `rust-toolchain`), which fail the same way at base.
