---
phase: 2
round: 7
reviewer: reviewer-renata
verdict: changes_requested
base: 88f0b81fcad4abaf3b2ce810d7a4d36036469bb4
head: 88d3a017ef2d2094b2d41e6cbfedebe1c41dfb86
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 7

This round reviews the fix for round 6. The code candidate is `0a3ee2b`. It changes only `scripts/supply-chain/osv.mjs`
(4 lines in `next`, for R6-01). `4e3726a` adds round-6-fixes.md, and HEAD `88d3a01` adds only the tdd-check outputs.
`git diff --stat 9bc3c68 88d3a01` shows osv.mjs plus files under `reviews/phase-2/`, and nothing else. The committed
`tdd-check.json` named head `4e3726a`, not HEAD, so I reran `tdd-check.sh 2` at `88d3a01`. It gives the same status and
the same three problems, and I commit its outputs with this review.

Summary: **R6-01 is resolved.** The loop change keeps behaviour, and the SonarCloud quality gate is green on `4e3726a` and
`88d3a01`. The S2189 issue is closed as `FIXED`, not marked as a false positive. The fix introduces nothing new in the
code. Every local check passes at HEAD.

R6-02 and R6-03 remain open. The operator's written acceptance of both is relayed in round-6-fixes.md, but it is not
yet in operator-accepted.md, which records only the round 3 acceptance. A reviewer cannot waive them, so they carry
over as R7-02 and R7-03. While they are open, `tdd_check` stays `fail`, so the verdict cannot be `approved`.

There is one new blocking row, R7-01, and it is about evidence, not code. No GitHub Actions CI run exists for `4e3726a`
or `88d3a01`. The newest run on the branch is still 51071146263 on `00bde13`. I checked the checks API about 15 minutes
after the push (the SonarCloud analysis completed at 13:52Z, the last check was at 14:07Z). Only the two SonarCloud
check runs exist on these commits, and no `Gate:` job. I cannot obtain this evidence from here, so under the escalation
rule it is a blocking row.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R7-01 | blocking | CI on `4e3726a` / `88d3a01` (checks API, actions runs API) | The CI `Gate:` jobs have not run on the current candidate. The checks API for `88d3a01` and `4e3726a` lists only `SonarCloud` and `SonarCloud Code Analysis`, and `0a3ee2b` has no check runs at all. `actions/runs` for the branch still ends at 51071146263 (`00bde13`), checked at 14:07Z, 15 minutes after the push. The workflow fires on `pull_request` to `main` (ci.yml:32-36), so a run was expected. The equivalent local checks all pass at HEAD (see Checks run), and the change is a 4-line loop reshape, so I expect CI to pass. But a run that does not exist is not a pass. | Get a CI run on the pushed head where all 24 `Gate:` jobs succeed, including `Gate: all`, and cite the run id. Or the operator accepts this gap in writing. |
| R7-02 | blocking | reviews/phase-2/red-commits (no `fix-5` line); operator-accepted.md | This is R6-02 unchanged. The operator's acceptance (the fix-5 red evidence is the round 6 reproduction at `044706d`, and the index.js line is test wiring) is relayed in round-6-fixes.md, but operator-accepted.md still holds only the round 3 acceptance. The orchestrator said it will add this one when it records the phase-2 accept. | Record the operator's acceptance of R6-02 in operator-accepted.md. No code change. |
| R7-03 | blocking | reviews/phase-2/tdd-check.json (rerun at `88d3a01`) | This is R6-03 unchanged. Base exit 2, scaffold exit 2 (`SyntaxError: ... does not provide an export named 'lockfileClosure'`, check-final-tests-on-scaffold.log:4073), HEAD exit 1. The HEAD failures are again only the three `yaml`-less worktree tests: cargo-pins (check-head.log:454), operator-id (:766) and rust-toolchain (:1035). The same three appeared in round 6. The extension of the round 3 acceptance to the scaffold lane is relayed in round-6-fixes.md, but it is not yet in operator-accepted.md. | Record the operator's extension of the acceptance in operator-accepted.md. The verdict cannot be `approved` while `tdd_check` is `fail`. |
| R7-N1 | note | scripts/supply-chain/osv.mjs:62 | `if (expired) break;` never changes the outcome in practice. `expired` becomes true only in the deadline callback, which also empties the queue (:55). After that, `request` rejects before it queues (:73), so `queue.length > 0` already stops the loop. My differential probe confirms this: removing the line gives 0 differences in 3000 seeds. The old `!expired` term was redundant in the same way. It is kept as defence in depth against a synchronous timer, and that is harmless. | None. |

## Contract fidelity

- **R6-01, osv.mjs:61-62.** The old loop was `for (left = queue.length; left > 0 && running < limit && !expired; left -= 1)`.
  The new loop is `for (left = queue.length; left > 0 && queue.length > 0 && running < limit; left -= 1) { if (expired) break; ... }`.
  - The deadline check still runs before each `shift`, at the same point, so the order of operations is unchanged.
  - Within the pool's invariant (R6-N2: a job is queued only when every slot is full), `left > 0` implies
    `queue.length > 0`, so the added term never stops a pass that the old loop would have run.
  - Outside that invariant (synchronous re-entry through an injected `fetch`), the old loop could `shift()` from an
    empty queue and call `start` on `undefined`. The new loop stops instead. So it can only differ in a state that
    R6-N2 showed is unreachable, and there it is safer. The 8-slot bound (`running < limit`) and the 90 s deadline
    (contracts/cli.md § Network) are unchanged.
- **Differential probe** (scratch, not committed). The old module (`9bc3c68`) ran against the new one (`0a3ee2b`) under
  a deterministic fake clock and a fake `fetch`. The seeds used random pool limits of 1-4, random deadlines, 1-30
  requests, random latencies and failures, the 60 ms per-request timeout and, in 30% of seeds, synchronous re-entrant
  `pool.request` calls from inside `fetch`. I compared the full event log (start order, results and rejection
  messages). Result: **0 differences in 3000 seeds**, and the concurrency limit was never breached. Coverage over 1000
  seeds: deadline hit in 762, timeout in 766, re-entry in 259.
- **The probe can fail.** Mutating the bound to `running <= limit` gave 459 differences and 459 limit breaches in 500
  seeds.
- **Nothing new introduced.** The only code change since round 6 is this hunk. The comment now says why `queue.length`
  is in the condition. No test changed (`git diff 9bc3c68..88d3a01 -- '*.test.mjs'` is empty).

Lenses:
- **security:** the fail-closed paths are unchanged. The deadline still rejects every queued job and aborts every
  active one (osv.mjs:52-56), and a request after the deadline still rejects (:73). The probe shows the same rejection
  messages. No check is weakened.
- **ci-perf:** the change adds no test and no step. The supply-chain proof leg took 1.8 s and the hygiene proof leg
  136 s locally, the same as round 6 (138 s, against the 10-minute budget). The CI wall time on the candidate cannot be
  measured, because CI has not run (R7-01).
- **docs-hygiene:** round-6-fixes.md and the rerun's logs and `tdd-check.json` contain no home, temp or root paths. I
  grepped for `/home/`, `/tmp/`, `/root/` and `/Users/` and found none, and the logs use `<repo>` and `<tmp>`. So no
  redaction was needed. `pnpm hygiene` gives 0 findings. round-6-fixes.md matches the code: its claims (`expired` out
  of the condition, `queue.length` in it, no red because behaviour is kept) are true as read.

## Test quality

No test was added, changed, skipped or loosened this round. `git diff 9bc3c68..88d3a01 -- '*.test.mjs'` is empty. No red
test is needed, because the change keeps behaviour, as the differential probe shows. The existing pool tests still pass
(`osv.test.mjs` 18/18): at most 8 in flight, the deadline aborting every pending request, and the per-request timeout.
The red evidence for earlier rounds is unchanged. The scaffold is still not usable as red evidence (R7-03).

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `tdd-check.sh 2` (rerun by me) | 88d3a01 (code = 0a3ee2b) | **fail**: base exit 2, scaffold exit 2, HEAD exit 1. The same three problems as round 6 (R7-03). Red commits phase, fix-1, fix-2 and fix-4 exit 1. |
| `pnpm install --frozen-lockfile --offline` | 88d3a01 | up to date |
| `pnpm hygiene` | 88d3a01 | pass, 0 findings |
| `pnpm lint` | 88d3a01 | pass (exit 0) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | 88d3a01 | pass, 458/458 |
| `pnpm test:scripts` | 88d3a01 | pass, 555/555 |
| `node --test scripts/supply-chain/osv.test.mjs` | 88d3a01 | pass, 18/18 |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | 88d3a01 | pass: `supply-chain proven (clean 0, planted 1)`, 1.8 s |
| `node scripts/gate-proof.mjs leg --gate hygiene` | 88d3a01 | pass: `hygiene proven (clean 0, planted 1)`, 136 s |
| `node scripts/gate-proof.mjs coverage` | 88d3a01 | ok |
| `node scripts/supply-chain/check.mjs` (offline) | 88d3a01 | pass: `0 entries, no offline defect` |
| Differential probe of the pool, old against new, plus a mutation sanity check (scratch, not committed) | 9bc3c68 / 0a3ee2b | 0 differences in 3000 seeds. The mutant is caught (459/500). |
| SonarCloud, checks API | 4e3726a, 88d3a01 | **success**: `SonarCloud Code Analysis` "Quality Gate passed", 0 new issues. `0a3ee2b` itself has no check runs; it was pushed together with `4e3726a`. |
| SonarCloud public API: `qualitygates/project_status` and `issues/search` for pull request 92 | PR 92 at 14:0xZ | status `OK`, every condition OK (new reliability rating 1). 0 open issues. Of the 11 resolved issues, all are `CLOSED FIXED`, including S2189 at osv.mjs (updated 13:51:47Z). None is a false positive or accepted. |
| CI `Gate:` jobs, checks API and actions runs API | 4e3726a, 88d3a01 | **not run**: no workflow run exists for either commit as of 14:07Z, about 15 minutes after the push (R7-01). The last CI run is 51071146263 on `00bde13` (success, previous code). |
| `node scripts/supply-chain/check.mjs --online` | — | **not run**: the network is not reached from here. The pool change is covered by osv.test.mjs and by the differential probe. |
| `cargo fmt` / `cargo clippy` / `cargo test` | — | not run separately: no Rust changed. The cargo lane of `tdd-check.sh` passed. |

## Earlier findings

| Round 6 | Status | Evidence |
|---|---|---|
| R6-01 | **resolved** | osv.mjs:61-62. Behaviour is kept (Contract fidelity, probe). The SonarCloud quality gate passed on `4e3726a` and `88d3a01`. S2189 is `CLOSED FIXED`, with 0 open issues on PR 92. |
| R6-02 | **open, accepted by the operator but not yet recorded** (R7-02) | round-6-fixes.md relays the acceptance, but operator-accepted.md does not contain it. |
| R6-03 | **open, accepted by the operator but not yet recorded** (R7-03) | The tdd-check rerun at `88d3a01` shows the same three problems. The acceptance is relayed in round-6-fixes.md but is not in operator-accepted.md. |
| R6-N1, R6-N2 | notes, no change needed. R6-N2 no longer applies, because `queue.length` is now in the loop condition. | osv.mjs:61 |

Apart from R7-01 (CI has not run on the candidate), the only things left are R6-02 and R6-03 (R7-02, R7-03). Both need
the operator's acceptance recorded, and neither needs a code change.
