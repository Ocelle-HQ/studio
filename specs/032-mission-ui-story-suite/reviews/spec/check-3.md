---
check: 3
verdict: clean
input_digest: sha256:02464c910f59e1506742dd65d5ca1490d7b29e044e90caeeab123f6c2e5500ef
---

# Spec check 3

Earlier check: every finding of check 2 is resolved as `check-2-fixes.md` says.

- SPEC-2-01: the Context (line 54-59), US8 (line 277-278), FR-012 (line 384-385, 389-390), FR-017 condition 1
  (line 416-418) and FR-018 (line 448-449) record each operator answer as "decided by human:MOES-Media, relayed by
  orchestrator ...". This matches triage 032's `decided_by: "human:MOES-Media"`, so constitution VIII's "operator
  decisions with the operator's id" holds.
- Gate answer on shared inputs (option i): FR-012 (line 385-390), US5 scenarios 4, 5 and 8 (line 193-214), FR-014
  (line 399-401) and SC-003 (line 477-479) state it the same way. A shared input alone never selects a browser project.
  A shared-input-only phase logs "browser projects not selected (shared input only)". The non-browser suites keep spec
  014 FR-008's rule.
- SPEC-2-02: FR-008 (line 361-365) now maps mission-shell test helpers outside `test/logic/` to `unit`, and US5
  scenario 7 and SC-003 cover the case.
- SPEC-2-03: US2 scenario 2 (line 106-109) now says "mapped" and points to FR-012's not-selected case.
- SPEC-2-04: FR-013 (line 391-394) and US6 scenario 2 now measure the mission-shell suite, so SC-004's 60 s budget is
  measured and reported.
- SPEC-2-05: SC-006 (line 490-497) adds the child-process-error fixture and says one fixture per refused case
  overall, with every error source used at least once.

New check of the amended spec: no `[NEEDS CLARIFICATION]` remains, and no vague word without a measure. Every FR and
SC can be shown false by a fixture or a committed record. Every story has a priority, an independent test and
Given/When/Then scenarios whose results can be observed: exit codes, log lines, `tdd-check.json` fields and selection
output. FR-008, FR-012, FR-018 condition 1 and US5 agree on the path sets: `packages/mission-ui/test/**`, and
mission-shell `test/**` outside `test/logic/`. They also agree on the shared-input exception. The constitution check
found no conflict. FR-007 bars any stand-in, and the source-only and shared-input-only cases are logged as not
selected, never as a silent pass (VIII). FR-016 keeps the CI gate untouched. The view-state, theme, width and keyboard
edge cases do not apply to a flow-tooling spec.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
