---
check: 5
verdict: issues
input_digest: sha256:cc0a6bb3f7214bb008a44c2f0561da5d9b0d57c6b1d09a60c6be260cd9141619
---

# Spec check 5

This check is two past the cap of 3 (`tooling/speckit/governance/bounds.json`, `spec_checks`). The operator approved
it at the gate "spec-check-beyond-cap approve" (`approvals.md`, row of 2026-12-31T01:07:06Z, human:MOES-Media, recorded
in commit a0addb09). It checks the spec as the ARCH-001 tasks fix (commit 12299476) amended it after check 4
(0cf27926): the Context's ARCH-001 block (line 107-119), US3 scenario 6 (line 200-205), the new Edge Case (line
430-431), FR-019 (line 583-591) and SC-003's timeout and bound cases (line 616-618). No other line of `spec.md` or
`checklists/requirements.md` changed since check 4.

Earlier check: check 4 had no blocking or operator finding, so there is nothing to confirm as resolved. Its notes
SPEC-4-01 to SPEC-4-06 are still open in the text (for example line 38 still says "031 itself changes no tooling");
they stay notes.

New check of the amendment:

- The amendment is recorded with the operator's id (ARCH-001 = remediate, decided by human:MOES-Media) in the Context
  (line 107-108) and at FR-019 (line 590-591), and matches `reviews/phase-1/architecture-1-decision.md`. That meets
  constitution VIII and IX.
- FR-019 is testable and fail-closed: a fixed default (300 s), a per-run bound, the named cause "unusable: tool timed
  out", the bound and its source logged, every started process ended (including a browser in its own process group),
  no 0 or 1 from a timed-out run, no retry and no longer bound (spec 014 FR-010). US3 scenario 6, the Edge Case and
  SC-003 state the same outcome, and SC-003 has a tooling test for the timeout and for an unusable bound value. Leaving
  the values allowed and the caller's setting to the plan is a correct scope split.
- No `[NEEDS CLARIFICATION]` is added. No vague word without a measure. No constitution conflict: the bound makes a
  run that never ends visible and unusable (VIII) and relaxes no check (IX).
- The amendment's own list of changed requirements (line 118-119) leaves out the requirements whose real-tree part the
  new fact changes: US4 scenario 1, FR-006, SC-002, US6 and FR-013. See SPEC-5-01 and SPEC-5-03.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-5-01 | operator | spec.md US4 scenario 1 (line 226-230), FR-006 (line 461-464), SC-002 (line 608-612); Context ARCH-001 (line 110-114) | US4 scenario 1 and SC-002 require the mission-ui suite, run on the real tree at the base commit "in a fresh worktree", to show every file that fails to load as 2 with `missing-package` naming `@spec-kitty/…`. The new Context fact says mission-ui `unit` never ends in a worktree with an empty vite cache, and FR-019 then records the tool as 2 "tool timed out" and counts no result the run left. So a run in a fresh worktree gives no per-file result at all, and the per-file part of US4 scenario 1 and SC-002 cannot be shown as written. The phase-1 evidence (`reviews/phase-1/real-tree-run.md`) gets the per-file table only from a second run in the same worktree, after the first run filled the vite cache. US6 scenario 1 (line 320-322) says a run with a filled vite cache is not a fresh-worktree figure. Whether such a run meets the evidence requirement is a decision about accepting evidence, so only the operator can make it. | Operator question below. Then either reword US4 scenario 1, FR-006 and SC-002 to the accepted run (for example "a second run in the same fresh worktree, after the first run filled the vite cache; the first, cold run is 2 `timeout`"), or keep the wording and record that this evidence waits for 031 or for the vite warm-up follow-up (plan D12). Add these requirements to the amendment's list on line 118-119. |
| SPEC-5-02 | note | spec.md US4 "Why this priority" (line 216-217), US1 "Why this priority" (line 130-131) | US4 says 031 phase 1 relies on the per-file missing-package classification. Under FR-019, every flow worktree that selects mission-ui on the real tree gives `unit` 2 `timeout` with no files until 031 removes the `@spec-kitty/*` imports (plan D12, "Not done here"). So the classification that 031 phase 1 relies on is not in its flow runs; only `perf` classifies per file. The Context says the cold run ends with no verdict (line 113-114). It does not say what this means for 031 phase 1 or for US1's reason. | Add a sentence to US4's reason (or to the ARCH-001 block) saying that, until 031 removes the imports or the cache is warmed, mission-ui `unit` in flow worktrees is 2 `timeout` with no per-file classification. |
| SPEC-5-03 | note | spec.md US6 scenarios 1 and 3 (line 318-329), FR-013 (line 513-519), SC-004 (line 634-637) | US6 and FR-013 measure mission-ui `unit` cold and warm in fresh worktrees with an empty `node_modules/.vite`, and a whole `tdd-check` of a mission-ui range. On the real tree both `unit` runs now end at the FR-019 bound. FR-013's lower-bound clause covers files that "fail to load", not a tool that times out. SC-004 still passes, because it requires recording and reporting, not meeting the budget. But the spec does not say how a timed-out figure is recorded. | Say that a `unit` figure ended at the bound is recorded as "ended at the bound (`timeout`)", with the bound and its source, as a lower bound, and reported at the phase gate (plan D12 already says this). |
| SPEC-5-04 | note | spec.md FR-010 (line 486-488) vs FR-019 (line 584-585) | FR-010 makes the cache-location variable the only caller browser variable that a flow worktree run keeps. FR-019 lets a caller set another bound for each browser tool run. If the bound variable counts as a browser variable, FR-010 clears it in flow runs and FR-019's caller setting never reaches them. plan.md D12 and data-model.md decide that it is not a browser variable and is passed through, so planning does not build the wrong thing. The spec text alone does not say so. | In FR-010 or FR-019, say that the FR-019 bound setting is passed through to worktree runs and is not one of the cleared browser variables. |

## Operator question

SPEC-5-01: On the real tree at this mission's base, mission-ui `unit` never ends in a fresh worktree's first, vite-cold
run, and FR-019 makes that run 2 "tool timed out" with no per-file results. Does a second run in the same fresh
worktree, after the first run filled the vite cache, meet US4 scenario 1, FR-006 and SC-002 (every file that fails to
load is 2 naming `@spec-kitty/…`)? Or does that per-file evidence wait for 031, or for the vite warm-up follow-up
(plan D12)?
