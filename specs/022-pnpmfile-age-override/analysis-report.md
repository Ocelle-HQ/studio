---
analyzed_at: 2026-12-27T21:05:51Z
input_digest: sha256:7d0820045f67af3629ce248f3ecd1017bcf81c064d644370bac8559f45418c83
critical: 0
high: 0
medium: 0
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md) checked against `.specify/memory/constitution.md`. Re-run after
tasks.md commit 0b5236e. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook (only
`after_specify`), so no hook ran. (The previous report said the file was absent; that was wrong, and no hook would
have changed.)

Resolved since the previous analysis (253d5e3): C1 (T004 now cites data-model.md "Age-override finding" `line` and
`message` with their constraints), C2 (T008 cites `Hygiene plant.ciCommand`; T010 cites `Hygiene plant.expectFailPattern`
and `Hygiene plant.ciCommand`), U1 (the Tests preamble names `base.sh <N>`, tasks.md:L8-9) and I1 (the Format section
allows one label per story, tasks.md:L17). IDs of the remaining findings are kept.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U2 | Underspecification | LOW | tasks.md:L98 (T008), L150 (T014), L171; plan.md:L183-185 (Risks) | Tasks cite issue #139 for the other jobs' `pnpm install` residual, but spec, plan, research and quickstart name that residual without an issue number, so the docs and commit body point at an id no design artifact records. | Record #139 in plan.md Risks (the "Hooks in other gate jobs" bullet), or drop the number from T008/T014. |
| I2 | Inconsistency | LOW | spec.md:L216-219 (FR-001); plan.md:L122-126 (Design 10); tasks.md:L142-143 (T012); `tooling/speckit/governance/classes.json`:L118 | FR-001 defines a pnpmfile as any path segment starting `.pnpmfile.` (any case, `.pnpmfile.cjs.js`, `.pnpmfile.cjs/index.js`), but the security review-routing patterns gain only `.pnpmfile.mjs` beside the existing `.pnpmfile.cjs`. The Node-resolution forms fail hygiene anyway, so nothing can land, but the two definitions of "a pnpmfile" drift. | Either note in plan Design 10 that routing covers only the default names because the rest fail hygiene, or add a glob such as `.pnpmfile.*` if the pattern syntax allows it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | Node-resolution forms and case in T001; fixture paths in T002 |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | Nested and not-YAML cases in T002 |
| FR-003 (scanned-text routes R6-R14) | Yes | T001, T004 | Every R-02 form in four place kinds |
| FR-004 (`--ignore-pnpmfile` no finding) | Yes | T001, T002 | |
| FR-005 (comments do not count) | Yes | T001 | |
| FR-006 (file, line, distinguishable message) | Yes | T001, T004 | Messages per contract; data-model constraints cited in T004 |
| FR-007 (no allowance) | Yes | T002, T004 | Exceptions-file entry and environment variable cases |
| FR-008 (test-first) | Yes | T003, T007, T009, T011 | Red commit plus `base.sh` / `red.sh` per phase |
| FR-009 (one plant per route group) | Yes | T009, T010 | P1-P4 |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015 | |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | research.md R-01 exists; pin tripwire in T001 |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | P1 self-deleting hook is the tamper proof |
| SC-001 (14 of 14 routes in tests) | Yes | T001, T002, T006 | |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | Fixture lowering to 0; P1 through the gate command |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | Leg time recorded in T010, budgets row in T014 (23 existing + 4 = 27 plants, checked against `gates/plants/hygiene/plant.json`) |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown) | data-model.md:L24 | T004 | Cited in T004 (tasks.md:L66) with "0 when unknown". Consistent. |
| `Age-override finding.message` (no setting value) | data-model.md:L24-25 | T004 | Cited in T004 (tasks.md:L66-67): matched token only, never a value. Consistent. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L31-33 | T008, T010 | Cited in T008 (tasks.md:L96) and T010 (L121); T008's command is identical to data-model.md:L33. Consistent. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L34 | T010 | Cited in T010 (tasks.md:L120-121) with "no line numbers". Consistent. |
| Hook route (groups) | data-model.md:L5-18 | T001, T004, T005 | Grouping table, no field constraints; not applicable. |

**Constitution Alignment Issues:** none. VII (no absolute paths, fixtures in run-time temp dirs, findings never echo
values), VIII (a red commit alone per phase, `base.sh` then `red.sh`), IX (operator decisions cited via the spec gate
row; no merge by agents) and X (`git commit -s`, conventional subjects in every commit task) are reflected in tasks.md.

**Unmapped Tasks:** none. T003, T006 and T015 are commit-and-verify steps for their phases' mapped tasks.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 15
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH issue: `/speckit-implement` is not blocked by this analysis, and the tasks gate can proceed.
- LOW improvements, optional: record #139 in plan.md Risks (U2); note in plan Design 10 why routing covers only the
  default names, or widen the pattern (I2).
