---
analyzed_at: 2026-12-28T02:40:43Z
input_digest: sha256:ed321967de72edc3bc70e8fbad6392857b2c4eebde1fec6f8a2e060ccdac8812
critical: 0
high: 0
medium: 1
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md, approvals.md, phase reviews), checked against
`.specify/memory/constitution.md`. This run was made at HEAD 214a11a. The previous report (bca1237, run at 014e8a4)
had no CRITICAL or HIGH finding and one LOW finding, I1. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook, so no hook ran.

Changes to the analysed files since 014e8a4:

- spec.md, data-model.md, research.md, quickstart.md and contracts/hygiene-findings.md are unchanged.
- tasks.md: T007 and T008 are checked (phase 2 done: red 16599a2, green 70f1c64). 214a11a adds an ARCH-009
  amendment note to Phase 4 (tasks.md:L304-310) and widens T014 (tasks.md:L337-348) to `README.md` (`Gate: hygiene`
  row) and `docs/development-workflow.md` (§ Hygiene gate integration), with prerequisites T010 and T011.
- plan.md: the matching amendment note (plan.md:L80-84), Design 7 (L214-216), phase 4 (L247-248) and Project
  Structure (L281-282).

Outside the analysed files: phase 1 was accepted by the operator at round 4 (`reviews/phase-1/operator-accepted.md`,
`human:MOES-Media`, 2026-12-28T02:03:31Z) and phase 2 at round 1 (`reviews/phase-2/operator-accepted.md`, same id,
2026-12-28T02:27:25Z), both under the standing #63 tdd-gap acceptance (approvals.md row 2026-12-27T21:53:42Z).

I1 from the previous report is resolved. Phase 1 review round 4 (`reviews/phase-1/round-4.md:L63-66`) judged the
`workflowFindings` `YAMLParseError` skip acceptable. The skipped files are a subset of the files the age rule decodes,
so no invalid workflow passes. No fix task is needed.

The ARCH-009 amendment is accurate. `README.md:L491` still gives the hygiene gate as "`pnpm hygiene` and
`pnpm test:scripts`". `docs/development-workflow.md:L207` still says "The gate's CI command is unchanged". The CI step
(`.github/workflows/ci.yml:L73`) and the single plant `ciCommand` are both
`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`.
T014's new text names both stale lines and the command they should give. T012, T013 and T014 still touch different
files, so the `[P]` markers hold.

At 214a11a:

- `node scripts/check-hygiene.mjs` reports 0 findings and exits 0 (FR-011).
- `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs
  scripts/hygiene/hygiene.test.mjs` passes (158 of 158).
- `node scripts/gate-proof.mjs coverage` prints `coverage ok`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C8 | Coverage | MEDIUM | spec.md:L420-423 (FR-013); research.md:L279 (R-06); tasks.md:L293-297 (T010); reviews/phase-2/round-1.md:L33 (ARCH-010) | FR-013 requires the gate to run no repository hook code before its check. The phase 2 review (ARCH-010, note) found that the hygiene job runs `pnpm/action-setup` (11.18.0, `run_install: false`) before the gate step. It asked for confirmation, at the landing review or in the phase 3 proof leg, that this action runs no pnpm command with the checkout as its working directory. The reviewer could not inspect the action source. No task, plan line or research entry records this check. R-06 covers only the gate step and the plant commands, and T010 runs the proof leg locally, where `action-setup` does not run. ARCH-009 was folded into T014, but ARCH-010 has no home in tasks.md. | Add the ARCH-010 confirmation to T010 (or to a phase 3 or landing checklist line): cite the `action-setup` source at the pinned commit, or a CI log of the hygiene job, showing no pnpm command runs in the checkout before the gate step. If one does, R-06 and FR-013 need a spec or plan amendment. |
| I5 | Inconsistency | LOW | data-model.md:L56-60 (`Hygiene plant.ciCommand`: exactly this command, every plant); tasks.md:L261-263 (T007); scripts/hygiene/hygiene.test.mjs:L885-890; reviews/phase-2/round-1.md:L32 (R1-01) | data-model.md and T008 fix the hygiene `ciCommand` as an exact string, but T007's test checks only the node-first prefix. A plant command `<detectors> && pnpm hygiene && pnpm test:scripts` passes the test (the reviewer's probe at a47ccd0). The repository satisfies the exact form today, and the security property (FR-013) is the prefix, which the test does enforce. Only the tail of the command is untested. | Optional: either assert equality with the data-model command (test first, in a later phase), or reword data-model.md to say the prefix is the enforced part. No action blocks implementation. |
| U3 | Underspecification | LOW | plan.md:L80-84; tasks.md:L306-310; approvals.md (last `tasks approve` row 2026-12-27T21:19:55Z at 20c3321) | plan.md and tasks.md cite "operator answer (a)" for ARCH-009, relayed by the orchestrator session. No approvals.md row records that answer with the operator's id. It widens docs scope only and relaxes no standard. The last `tasks approve` row (at 20c3321) predates 214a11a and the other later task edits, so the tasks gate after this analysis is where the operator's id would cover it. | When the operator records the tasks gate (`tooling/speckit/bin/record-gate.sh tasks approve`), name ARCH-009 (a) in the note. No artifact text change is needed. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | |
| FR-003 (pnpmfile mention, R13 / R14; decoded YAML in workflow and action `*.yml` / `*.yaml`; raw-text other action files) | Yes | T001, T004, T016, T017, T018, T019 | GitHub expressions and shell quoting are out of scope (#153) |
| FR-004 (four ignore forms, no finding) | Yes | T001, T002, T016, T018 | |
| FR-005 (comments: YAML comments as the parser defines them; `.npmrc` comment lines; none in other action files) | Yes | T001, T016, T018, T019 | |
| FR-006 (file, line, distinguishable message, matched token) | Yes | T001, T004, T016, T018, T019 | |
| FR-007 (no allowance) | Yes | T002, T004 | |
| FR-008 (test-first) | Yes | T003, T007, T009, T011, T016, T018, T019 | |
| FR-009 (one plant per route group) | Yes | T009, T010 | |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015, T017, T018, T019 | 0 findings at 214a11a |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010, T014 | T007/T008 done. T014 updates README and development-workflow (ARCH-009). Setup-step check open (C8) |
| SC-001 (14 of 14 routes, C4/C5 forms, bare mention, ignore forms, C6/C7 forms, Q1/Q3 cases) | Yes | T001, T002, T006, T016, T018, T019 | |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006, T016, T018, T019 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown; YAML node range in `*.yml` / `*.yaml`; raw line in other action files) | data-model.md:L43-52 | T004, T016, T018, T019 | Consistent and unchanged. |
| `Age-override finding.message` (matched token only) | data-model.md:L43-52 | T004, T016, T018, T019 | Consistent and unchanged. |
| `Hygiene plant.ciCommand` (node-first command, exactly, every plant) | data-model.md:L56-60 | T008, T010 | T008 and T010 cite it. ci.yml:L73 and all 23 plants hold the exact command. The test enforces only the prefix (I5). |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L61 | T010 | Consistent and unchanged. |
| Hook route (groups) | data-model.md:L5-39 | T001, T004, T005, T018, T019 | A grouping table with no field constraints, so this check does not apply. |

**Constitution Alignment Issues:** none.

- VII: the artifacts and this report hold no absolute paths. Hygiene reports 0 findings at 214a11a.
- VIII: phase 2 red commit 16599a2 changes only `scripts/hygiene/hygiene.test.mjs`, before green 70f1c64. The red
  failure is shown in `reviews/phase-2/red-phase-local.log`, under the accepted #63 gap. The ARCH-009 answer is
  cited but not yet recorded with the operator's id (U3). It relaxes nothing, and the tasks gate will record it.
- IX: phases 1 and 2 were accepted without approval by the operator, with the operator's id. The I1 deviation was
  judged by the independent phase 1 review, not by an agent acting alone. The tasks text at HEAD still needs the
  operator's tasks gate (U3).
- X: the commits since 014e8a4 are signed off and have conventional subjects.

**Unmapped Tasks:** none. T003, T006 and T015 are the commit-and-verify steps for the mapped tasks of their phases.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 19 (T001 to T019)
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH finding. After the tasks gate, implementation can continue with Phase 3 (T009, T010).
- C8 (MEDIUM): add the ARCH-010 check to T010 or a landing checklist line. It should confirm from the pinned
  `pnpm/action-setup` source or a CI log that no pnpm command runs in the checkout before the hygiene gate step.
  Edit tasks.md manually, then re-run `/speckit-squad-analyze`.
- U3 (LOW): name ARCH-009 (a) in the note of the next `record-gate.sh tasks approve`.
- I5 (LOW): optional. Tighten the `ciCommand` test to the exact data-model command, or reword data-model.md to say
  the prefix is what is enforced.
