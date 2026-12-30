---
phase: 2
round: 2
reviewer: human:MOES-Media
verdict: changes_requested
base: 11d67945b32344644460827b69a030e5dbc1da55
head: a7640e08a0ad2c80948eb46197025ac621037c86
tdd_check: exempt
lenses: [operator]
---

# Phase 2 review, round 2 (operator round at landing, SonarCloud)

Operator round at landing (/ocelle-land rule 9). Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the
operator's instruction, given in the orchestrator session on 2026-12-29. It is a decision record, not an independent
review; the fix that follows is reviewed in the next round.

SonarCloud fails its quality gate on PR #178 (new_security_rating C, required A). The operator's decision, quoted:
"fix 1, 2 and 4 in the research scripts as you proposed, and 3b, the code fix with /bin/bash at lib.mjs:194, through
the phase 2 fix loop. Nothing gets marked safe in SonarCloud." Findings 1, 2 and 4 are research scripts under
specs/027-hygiene-proof-leg-cost/research/ and are fixed in a landing commit outside this phase. This round covers
finding 3.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-01 | blocking | scripts/gate-proof/lib.mjs:194 | javascript:S4036: `runTraced` starts `bash` by a PATH lookup. | Start the traced runner as `/bin/bash`. The run's environment, including `PATH` for the ciCommand, is unchanged. Test-first: a traced run whose `PATH` holds no bash fails before the fix and passes after it. |
| OP-02 | blocking | scripts/gate-proof/lib.mjs (traced leg) | With a fixed `/bin/bash`, a bash older than 4.1 (macOS ships 3.2) has no `BASH_XTRACEFD`, so no stage is traced. Today that already fails as "no refusing stage", which is explicit but gives no cause. | Before the first traced run, probe `/bin/bash`'s version. Below 4.1, refuse the leg with "stage tracing needs bash 4.1 or later at /bin/bash (found X.Y)" before any run starts. No design change: a traced planted run still never records a null stage. Test-first, with a fake bash version where a test can observe it. |

## Notes

- lib.mjs:136 (`run()`, `sh -c` by PATH) is main's untraced path. Sonar does not flag it, and it is out of scope here: follow-up.
- SC-001 and SC-002 must still hold. Code changes, so L2 needs two CI hygiene runs at the new final head.
