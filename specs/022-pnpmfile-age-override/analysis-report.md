---
analyzed_at: 2026-12-28T01:07:12Z
input_digest: sha256:a631d35e1272a6ae29d2ea5edf6f3caeb2152fa3ca55a4f544fbc5be756fae4d
critical: 1
high: 0
medium: 0
low: 0
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md, approvals.md), checked against `.specify/memory/constitution.md`. This
run came after the U1 residual and LOW fold-in (34e0a79), which answered the previous report (604f5f1, run at
6cff874). It was run at HEAD 34e0a79. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze`
hook, so no hook ran.

The fold-in agrees across the artifacts. The previous findings are resolved in the text:

- U1: GitHub expressions (`--pnpm${{ '' }}file`, `H${{ '' }}OME=`) are named as accepted residual risk (#153). They
  appear in the spec amendment note (spec.md:L89), Edge Cases (L352-355), Out of scope (L485-489), the contract's
  2026-12-28 amendment, research R-02, the plan amendment note, plan Design 3 and Risks, the tasks note (tasks.md:L181)
  and the checklist.
- U2: a shell line continuation inside a word (`--pnpm\` then `file`) is listed among the Q2 (a) shell-quoting forms
  in Edge Cases, Out of scope, research R-02 and plan Design 3 and Risks.
- I1: the `workflowFindings` skip on `YAMLParseError` is recorded in plan Design 3 and T019 step 2. It matches the
  code (scripts/check-hygiene.mjs:L140-150). The skipped files (`.github/workflows/[^/]+\.ya?ml`,
  `.github/actions/[^/]+/action\.ya?ml`) are a subset of the decoded files (`WORKFLOW_FILE`, `ACTION_YAML_FILE` in
  scripts/supply-chain/workspace.mjs:L181-182), so the plan's "none escapes both rules" holds.
- I2: the contract's pnpmfile mention bullet (L54) and data-model L48 now carry the `*.yml` / `*.yaml` qualifier.
- I3: FR-003 names `.github/workflows/*.yml` / `*.yaml` (spec.md:L368-369), matching the contract and the code.

At 34e0a79:

- `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs
  scripts/hygiene/hygiene.test.mjs` passes (158 of 158).
- `node scripts/check-hygiene.mjs` reports 0 findings, so FR-011 holds.

Commit 34e0a79 changed only docs under the feature directory. No code or tests changed.

One constitution finding remains. It is about the operator's record, not the text of the rule.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| D1 | Constitution Alignment | CRITICAL | approvals.md (last row 2026-12-28T00:38:59Z, spec approve at 2fc4186); spec.md:L82-88 (Q3 (a) note), L89-95 (U1 (a) note); plan.md:L66, L71-77, L182-186; tasks.md:L176, L181-186, L238-241; contracts/hygiene-findings.md:L196-208 | Three operator decisions have no operator-id record. The artifacts cite them as "per operator Q3 (a)", "per operator U1 (a)" and "a deviation the operator accepted into review as documented" (I1). Each cites only "relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck", in the text and in commit bodies 4669604 and 34e0a79. Every earlier decision has an approvals.md row with the operator's id, written by `record-gate.sh`. The 2fc4186 re-approval row names "C3, C4/C5 b, C6/C7 a" and "Q1 a", "Q2 a". No row names Q3, U1 or the I1 deviation. The last spec approval is at 2fc4186. The spec at HEAD has two later amendments, Q3 (4669604) and U1/U2/I3 (34e0a79), and neither was approved. U1 (a) accepts a security residual (a route GitHub expressions spell gives no finding). Constitution VIII: acceptance is judged on "operator decisions with the operator's id" recorded in the repository. Constitution IX: approving a spec stays with the operator, and "Quality and security standards are not relaxed without explicit operator approval". Neither principle can be shown to hold from the repository at HEAD. The previous report (604f5f1) listed Q3 (a) under IX as "cited with the approvals row". That was wrong: no row exists for Q3. | Escalate to the operator. This analysis does not resolve it. If the operator confirms, the orchestrator runs `tooling/speckit/bin/record-gate.sh spec approve "<note>"` at HEAD. The note should name Q3 (a), U1 (a) (residual, #153) and the I1 `workflowFindings` deviation accepted. If the operator does not confirm a decision, revert the matching amendment. No spec, plan or task text needs to change if the decisions are confirmed. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | |
| FR-003 (pnpmfile mention, R13 / R14; decoded YAML in `.github/workflows/*.yml` / `*.yaml` and action `*.yml` / `*.yaml`; raw-text other action files) | Yes | T001, T004, T016, T017, T018, T019 | GitHub expressions and backslash-newline are out of scope (#153). No task asserts them, as tasks.md:L181 states |
| FR-004 (four ignore forms, no finding) | Yes | T001, T002, T016, T018 | |
| FR-005 (comments: YAML comments as the parser defines them; `.npmrc` comment lines; none in other action files) | Yes | T001, T016, T018, T019 | |
| FR-006 (file, line, distinguishable message, matched token) | Yes | T001, T004, T016, T018, T019 | |
| FR-007 (no allowance) | Yes | T002, T004 | |
| FR-008 (test-first) | Yes | T003, T007, T009, T011, T016, T018, T019 | |
| FR-009 (one plant per route group) | Yes | T009, T010 | |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015, T017, T018, T019 | 0 findings at 34e0a79 |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | |
| SC-001 (14 of 14 routes, C4/C5 forms, bare mention, ignore forms, C6/C7 forms, Q1/Q3 cases) | Yes | T001, T002, T006, T016, T018, T019 | |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006, T016, T018, T019 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown; from the YAML node range in `*.yml` / `*.yaml`; raw line in other action files) | data-model.md:L43-52 | T004, T016, T018, T019 | T019 cites data-model.md "Age-override finding" with "`line` from the node range". L48 now carries the `*.yml` / `*.yaml` qualifier (I2). Consistent. |
| `Age-override finding.message` (matched token only) | data-model.md:L43-52 | T004, T016, T018, T019 | Consistent and unchanged. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L56-61 | T008, T010 | Consistent and unchanged. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L61 | T010 | Consistent and unchanged. |
| Hook route (groups) | data-model.md:L5-39 | T001, T004, T005, T018, T019 | A grouping table with no field constraints, so this check does not apply. |

**Constitution Alignment Issues:**

- D1 (CRITICAL, above): there is no operator-id record (VIII) for Q3 (a), U1 (a) or the I1 deviation. The spec at HEAD
  has not been approved since 2fc4186 (IX).
- VII: no absolute paths in the artifacts or in this report.
- VIII (test-first): unchanged since the last run. T019's red commit c9a9842 stands alone, before green 23443ee.
  34e0a79 changes no code.
- X: 34e0a79 is signed off and has a conventional subject.

**Unmapped Tasks:** none. T003, T006 and T015 are the commit-and-verify steps for their phases' mapped tasks.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 19 (T001 to T019)
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 1

## Next Actions

- D1 (CRITICAL): resolve this before Phase 2 (T007, T008) or `/speckit-implement` continues. Ask the operator to
  confirm Q3 (a), U1 (a) and the I1 deviation. Then have the operator record a spec re-approval at HEAD with
  `tooling/speckit/bin/record-gate.sh spec approve`, with a note naming those decisions. Any decision the operator does
  not confirm means reverting its amendment (4669604 or 34e0a79), then running `/speckit-squad-analyze` again.
- No spec, plan or task text change is needed once the record exists. Recording the gate does not change the analysed
  files, so this report's digest stays fresh.
