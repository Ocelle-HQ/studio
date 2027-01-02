---
check: 6
verdict: issues
input_digest: sha256:4e7f9b72c18f5c4f96295b8cb8c1db5673834fc5f205d88790a47654b643627f
---

# Spec check 6

This check is three past the cap of 3 (`tooling/speckit/governance/bounds.json`, `spec_checks`). The operator approved
it at the gate "spec-check-beyond-cap approve" (`approvals.md`, row of 2026-12-31T01:28:16Z, human:MOES-Media, recorded
in commit 9d2bf378). It checks the spec as the fixes for check 5 (commit 85e7cdb0) amended it after check 5 (7b9a1ca7):
the Context's second amendment block (line 121-138), US1 "Why this priority" (line 149-152), US4 "Why this priority"
(line 237-240), US6 scenarios 1 and 3, FR-013 (line 543-547), FR-019's interrupted-bound clause (line 620-624) and the
new note in `checklists/requirements.md`. No other line of `spec.md` or the checklist changed since check 5.

Earlier check: check 5 had no blocking finding and one operator finding, SPEC-5-01.

- SPEC-5-01 (operator): the fix note says it "stays answered (1), recorded by the operator in the re-gate note", and
  leaves US4 scenario 1, FR-006 and SC-002 unchanged. No such record exists on this branch: `approvals.md` has no spec
  gate row after check 5, and the only operator row since (2026-12-31T01:28:16Z) does not mention SPEC-5-01. The only
  trace found is a line in `docs/agent-state/EXECUTION-STATE.md` on another branch (commit 5ec94d55, not an ancestor
  of HEAD: "SPEC-5-01 operator (1) second warm run counts (note at spec re-gate)"). So the answer is not yet evidence
  in the repository with the operator's id (constitution VIII). See SPEC-6-01.
- SPEC-5-02: resolved as the fix note says. US4's reason no longer claims that 031 phase 1 relies on the
  classification and states the vite-cold limit (line 237-240); the Context states it (line 125-131).
- SPEC-5-03: resolved as the fix note says. FR-013 (line 543-547) and US6 scenarios 1 and 3 say how a run ended at the
  bound is recorded: "ended at the bound (`timeout`)" with the bound and its source, never a time or a lower bound
  against SC-004, figures that include it marked, every such run reported at the phase gate. SC-004 (line 667-670)
  still passes on recording and reporting, so the two agree.
- SPEC-5-04 (note): not addressed; FR-010 and FR-019 are unchanged. It stays a note (SPEC-6-03).
- The notes SPEC-4-01 to SPEC-4-06 remain notes, as check 5 said.

New check of the amendment:

- Each amendment is recorded with the operator's id: the Context block (line 121-123) and the FR-019 clause (line
  623-624) cite "decided by human:MOES-Media" for C1 and option (i). The amendment lists the requirements it changed
  (line 137-138), and the list matches the diff.
- The Context's limit (line 125-131) states a fact and a filed follow-up and names no route for 031. That is a correct
  scope cut: it leaves 031's own constitution VIII route to 031's plan and approval, and makes nothing in this mission
  depend on #216.
- The interrupted-bound clause is testable and fail-closed: the named signals, the whole process tree ended, the tool
  2 logged with the signal, no report read, never 0 or 1.
- No `[NEEDS CLARIFICATION]` added, no vague word without a measure, no constitution conflict, no implementation
  detail beyond what FR-019 already held.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-6-01 | operator | spec.md US4 scenario 1 (line 249-253), FR-006 (line 484-489), SC-002 (line 641-645) vs Context (line 125-128) and US4 "Why this priority" (line 237-240); `reviews/spec/check-5-fixes.md` row SPEC-5-01; `approvals.md` | The amended spec now says that every fresh flow worktree is vite-cold and gives mission-ui `unit` 2 "tool timed out" "with no per-file result" (line 127-128), and that the per-file classification shows only in a run whose vite cache is warm (line 239-240). US4 scenario 1 and SC-002 still require the real-tree run "in a fresh worktree" to show every file that fails to load as 2 naming `@spec-kitty/…`. These agree only under the operator's answer to SPEC-5-01 (1), that a second, warm run in the same fresh worktree counts. The fix note says this answer is "recorded by the operator in the re-gate note", and so leaves the three requirements unchanged. No such note or row exists on this branch: `approvals.md` has no spec gate row after check 5, and its latest row (2026-12-31T01:28:16Z) does not mention SPEC-5-01. The answer appears only in an agent-state line on another branch (commit 5ec94d55). Until it is recorded with the operator's id, the spec alone does not say whether the phase-1 evidence (`reviews/phase-1/real-tree-run.md`, a vite-warm second run) meets US4 scenario 1 and SC-002. Constitution VIII requires operator decisions to be recorded in the repository with the operator's id, so only the operator can close this. | Operator question below. The operator records SPEC-5-01 = (1) with their id, either in the spec re-gate row of `approvals.md` (as the fix note intends) or by asking for the answer to be cited inline at US4 scenario 1, FR-006 and SC-002, as the spec does for every other decision. |
| SPEC-6-02 | note | spec.md FR-019 interrupted clause (line 620-624) vs SC-003 (line 646 ff.) and Edge Cases (line 455-456) | FR-019's interrupted-bound clause has no matching case in SC-003's list of tooling tests or in the Edge Cases, and the amendment's list (line 137-138) does not name SC-003. The clause is testable, and tasks T017a already plans the red tests (fix note, E10), so planning does not build the wrong thing. But the spec's own success criteria do not ask for the proof. | Add to SC-003: "a bound interrupted by SIGINT, SIGTERM or SIGHUP (FR-019: process tree ended, tool 2 logged with the signal)", and an Edge Case line; add SC-003 to the amendment's list. |
| SPEC-6-03 | note | spec.md FR-010 (line 511) vs FR-019 (line 611-614) | Carried from SPEC-5-04, unchanged: the spec text alone does not say whether FR-019's caller bound setting passes through to worktree runs or is cleared with the browser variables under FR-010. plan.md D12 and data-model.md decide that it is passed through. | As SPEC-5-04. |

## Operator question

SPEC-6-01: Your answer to SPEC-5-01 ((1): a second run in the same fresh worktree, after the first run filled the vite
cache, meets US4 scenario 1, FR-006 and SC-002) is not recorded on this branch. `approvals.md` has no row for it, and
the check-5 fix note leaves the three requirements unchanged on the strength of a "re-gate note" that does not exist
yet. Do you confirm SPEC-5-01 = (1)? If so, should it be recorded only in the spec re-gate row of `approvals.md`, or
also cited inline at US4 scenario 1, FR-006 and SC-002?
