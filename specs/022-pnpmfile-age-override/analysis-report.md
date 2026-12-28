---
analyzed_at: 2026-12-28T01:11:15Z
input_digest: sha256:62f77bba7a9b80165b7e15af619ee2771c8de9d7107f09ac522d1daca4b0ce04
critical: 0
high: 0
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md, approvals.md), checked against `.specify/memory/constitution.md`. This
run was made at HEAD 014e8a4. The previous report (6822eb0, run at 34e0a79) had one CRITICAL finding, D1.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook, so no hook ran.

Changes since 34e0a79:

- a812a21 adds an approvals.md row: 2026-12-28T01:09:07Z, `spec approve`, `human:MOES-Media`, HEAD 6822eb0. Its note
  is "Q3 a, U1 a residual #153, lows folded, workflowFindings change to review".
- 014e8a4 rewords the I1 `workflowFindings` skip in three places: the plan amendment note (plan.md:L75-77), plan
  Design 3 (L182) and T019 step 2 (tasks.md:L241). It also adds a sentence to the contract's I1 bullet
  (contracts/hygiene-findings.md:L204-207). All four now say "a documented deviation, not operator-accepted, for the
  phase review to judge". Before, they said the operator had accepted it.
- spec.md, research.md, data-model.md and quickstart.md are unchanged. No code or test changed.

D1 from the previous report is resolved:

- Q3 (a) and U1 (a) now each have a row with the operator's id (VIII). U1 (a) accepts a security residual, and that
  acceptance is now recorded with the operator's id (IX, "not relaxed without explicit operator approval").
- The new spec approval is at 6822eb0. spec.md has not changed since 34e0a79, so the approval covers the spec text at
  HEAD (IX).
- The I1 deviation is no longer described as operator-accepted, which matches the note "workflowFindings change to
  review". No artifact still calls it accepted: a grep for "operator accepted", "accepted by the operator" and
  "accepted into review" finds only the #63 tdd-gap row in the phase 1 reviews, which is unrelated.

At 014e8a4:

- `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs
  scripts/hygiene/hygiene.test.mjs` passes (158 of 158).
- `node scripts/check-hygiene.mjs` reports 0 findings and exits 0, so FR-011 holds.

The I1 skip does not relax a gate:

- It only changes how a non-YAML workflow or composite action fails: exit 1 with the "is not YAML" finding, where
  before it was exit 2 (scripts/check-hygiene.mjs:L141-150). The gate still fails.
- Any other error still fails closed.
- The skipped files are a subset of the decoded files, so none escapes both rules.

Leaving the skip to the phase review follows IX. It is not a constitution conflict. One gap remains in how that review
is followed up (I1 below).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Underspecification | LOW | plan.md:L75-77, L182-187; tasks.md:L188, L238-241; contracts/hygiene-findings.md:L204-207; spec.md:L338-341 (Edge Case "not valid YAML is a finding"); tasks.md:L222-223 (T019 fixture case) | The `workflowFindings` skip is "for the phase review to judge", but nothing says what happens if the review rejects it. The code is already in green commit 23443ee, under T019, which is checked. No open task would undo or replace it. The review's options are also limited. The spec Edge Case and T019's fixture case (through the real script) require the "is not YAML" finding to print, so a plain return to the old crash (exit 2 before any output) would break them. A compliant alternative is to print the findings, then exit 2. | No action is needed unless the phase 1 review rejects the skip. If it does, add a red-then-green fix task that keeps the "is not YAML" finding printed and changes only the exit path. Re-run `/speckit-squad-analyze` after that change. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | |
| FR-003 (pnpmfile mention, R13 / R14; decoded YAML in `.github/workflows/*.yml` / `*.yaml` and action `*.yml` / `*.yaml`; raw-text other action files) | Yes | T001, T004, T016, T017, T018, T019 | GitHub expressions and backslash-newline are out of scope (#153). No task asserts them (tasks.md:L181-186) |
| FR-004 (four ignore forms, no finding) | Yes | T001, T002, T016, T018 | |
| FR-005 (comments: YAML comments as the parser defines them; `.npmrc` comment lines; none in other action files) | Yes | T001, T016, T018, T019 | |
| FR-006 (file, line, distinguishable message, matched token) | Yes | T001, T004, T016, T018, T019 | |
| FR-007 (no allowance) | Yes | T002, T004 | |
| FR-008 (test-first) | Yes | T003, T007, T009, T011, T016, T018, T019 | |
| FR-009 (one plant per route group) | Yes | T009, T010 | |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015, T017, T018, T019 | 0 findings at 014e8a4 |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | |
| SC-001 (14 of 14 routes, C4/C5 forms, bare mention, ignore forms, C6/C7 forms, Q1/Q3 cases) | Yes | T001, T002, T006, T016, T018, T019 | |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006, T016, T018, T019 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown; from the YAML node range in `*.yml` / `*.yaml`; raw line in other action files) | data-model.md:L43-52 | T004, T016, T018, T019 | T019 cites data-model.md "Age-override finding" with "`line` from the node range". Consistent and unchanged. |
| `Age-override finding.message` (matched token only) | data-model.md:L43-52 | T004, T016, T018, T019 | Consistent and unchanged. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L56-61 | T008, T010 | Consistent and unchanged. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L61 | T010 | Consistent and unchanged. |
| Hook route (groups) | data-model.md:L5-39 | T001, T004, T005, T018, T019 | A grouping table with no field constraints, so this check does not apply. |

**Constitution Alignment Issues:** none.

- VII: no absolute paths in the artifacts or in this report.
- VIII: every operator decision the artifacts cite now has an approvals.md row with the operator's id. The latest is
  2026-12-28T01:09:07Z, for Q3 (a), U1 (a) and sending the `workflowFindings` change to review. On test-first,
  T019's red commit c9a9842 stands alone, before green 23443ee. 014e8a4 changes no code.
- IX: the spec approval at 6822eb0 covers spec.md at HEAD. The I1 deviation is left to the independent phase review,
  not settled by an agent. The skip does not relax the gate: a non-YAML workflow still fails it.
- X: a812a21 and 014e8a4 are signed off and have conventional subjects.

**Unmapped Tasks:** none. T003, T006 and T015 are the commit-and-verify steps for their phases' mapped tasks.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 19 (T001 to T019)
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH finding. Implementation can go on with Phase 2 (T007, T008) after the tasks gate.
- I1 (LOW): the phase 1 review should judge the `workflowFindings` skip of 23443ee, as plan Design 3 and T019 say. If
  it rejects the skip, add a red-then-green fix task that keeps the "is not YAML" finding printed (spec Edge Case,
  T019 fixture case) and then fails closed. Re-run `/speckit-squad-analyze` after that.
- No spec, plan or task text change is needed now.
