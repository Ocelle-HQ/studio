---
phase: 5
round: 2
reviewer: human:MOES-Media
verdict: changes_requested
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: 5e0677e8ae2905f1f3327eeea40edefcd8385430
tdd_check: pass
lenses: [operator]
---

# Phase 5 review, round 2 (operator round at landing)

This is an operator round at landing. The lane session wrote it at the operator's instruction, which the orchestrator,
session_01PdRUzLLMTUsYhrGHpfXHck, relayed on 2026-12-27. It records a decision, not an independent review. The fix that
follows is reviewed in round 3 and by the fresh landing review.

At the phase 5 gate the operator was offered: "(a) Accept phase 5 at round 1. The design-file updates (R1-01/02/03) go
to /ocelle-land, together with the version bump (phase 1 R1-05) and the phase 4 `unattributed` wording." The answer,
relayed: "Your option (a): the design-file updates (R1-01, R1-02, R1-03) go to /ocelle-land, together with the version
bump and the phase 4 wording."

No code behaviour changes. OP-01 re-renders the installed extension. OP-02 to OP-05 bring the design text up to the
code that was already reviewed.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-01 | blocking | tooling/speckit/extensions/story/extension.yml:6 | The story extension is still at 2.2.0, though phases 4 and 5 changed `common.sh` and `tdd-check.sh` (phase 4 round 1, R1-05; plan D11). | Bump to 2.3.0 and re-render the copies by running `bash tooling/speckit/install.sh`. Do not hand-edit the renders or the registry hash. `sync-check` must stay green. |
| OP-02 | blocking | data-model.md ("Run result file", cargo entry) | `unattributed` appears in every cargo entry. After a successful build it also counts a non-zero test run with no `test result: FAILED`. data-model.md and D12 mention it only for build failures (phase 4 round 1, R1-02). | Document both points in data-model.md. No code change. |
| OP-03 | blocking | data-model.md ("Run result file", mission-shell `tools.svelte_check`) | `problems[]` is not documented, though `moduleRed` relies on it (phase 5 round 1, R1-01). | Add `problems[]` to the `svelte_check` entry: written only when non-empty, and any entry makes the tool 2. |
| OP-04 | blocking | contracts/story-suites.md:41-42; plan.md D14 | Both give `existsAt(sha, path)`, backed by `git cat-file -e`. The implementation passes a role (`base`, `head` or `scaffold`), and `tdd-check.sh` binds that role to its commit. The path counts as present only when `git cat-file -t` gives `blob` (phase 5 round 1, R1-02). | Update the contract and plan D14 to the role-keyed callback and the blob rule. |
| OP-05 | blocking | tasks.md (T049a) | T049a says the stub supplies existence data through stub environment variables. The implementation takes it from the fixture's own commits (phase 5 round 1, R1-03). | Reword T049a to match the implementation. |
