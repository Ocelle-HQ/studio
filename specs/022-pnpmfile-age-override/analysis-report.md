---
analyzed_at: 2026-12-27T21:03:58Z
input_digest: sha256:46ca856a63eb713783b24f11c1d4b8ffd615c7ca406c95e3c481a49262b3fd73
critical: 0
high: 2
medium: 0
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/022-pnpmfile-age-override` (spec.md, plan.md, tasks.md, data-model.md, research.md,
contracts/hygiene-findings.md, quickstart.md) checked against `.specify/memory/constitution.md`. No `before_analyze`
or `after_analyze` hooks are registered (`.specify/extensions.yml` is absent).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | data-model.md:L22-25 (Age-override finding); tasks.md:L32-45 (T001), L61-64 (T004) | The constrained fields `Age-override finding.line` (0 when unknown) and `Age-override finding.message` (never holds a setting's value, only the matched token) are cited against data-model.md only in T001, a test-only task. The implementing task T004 cites plan Design 1-5 and `contracts/hygiene-findings.md`, not data-model.md, so neither field has an implementing-task citation. Task wording does not contradict the canonical constraints. | Add to T004: "per data-model.md `Age-override finding.line` (0 when unknown) and `Age-override finding.message` (matched token only, never the value)". |
| C2 | Coverage | HIGH | data-model.md:L27-34 (Hygiene plant); tasks.md:L90-95 (T008), L108-112 (T009), L116-119 (T010) | The constrained fields `Hygiene plant.ciCommand` (exactly the node-first command, for every plant) and `Hygiene plant.expectFailPattern` (no line number) are cited against data-model.md only in T009, a test-only task. T008 (sets every `ciCommand`) and T010 (writes P1-P4) state matching values but cite research R-04/R-06 and the contract, not data-model.md. No contradiction: T008's command and T010's "no line numbers" match data-model.md. | Add data-model.md `Hygiene plant.ciCommand` to T008 and `Hygiene plant.expectFailPattern` / `Hygiene plant.ciCommand` to T010. |
| U1 | Underspecification | LOW | tasks.md:L7, L55 (T003), L86 (T007), L112 (T009), L134 (T011); `.specify/extensions/story/scripts/red.sh`:L18 | Each phase runs `red.sh <N> phase`, which exits with "run base.sh <N> first" unless `reviews/phase-<N>/base.sha` exists. No task or preamble names `base.sh <N>`; it is only implied by the story implement procedure. | Add "run `.specify/extensions/story/scripts/base.sh <N>` before the phase's first task" to the Tests preamble. |
| U2 | Underspecification | LOW | tasks.md:L95 (T008), L146 (T014), L167; plan.md:L183-185 (Risks) | Tasks cite issue #139 for the other jobs' `pnpm install` residual, but spec, plan and research name that residual without an issue number, so the docs and commit body point at an id no design artifact records. | Record #139 in plan.md Risks (the "Hooks in other gate jobs" bullet), or drop the number from T008/T014. |
| I1 | Inconsistency | LOW | tasks.md:L12-15 (Format), L32 (T001), L46 (T002), L61 (T004), L65 (T005) | The format defines one `[Story]` label per task; T001, T002 and T004 carry three and T005 two. Harmless, but tools that parse one label per task may miscount. | State in the Format section that a task may carry several story labels, or give the shared tasks one label (the earliest story). |
| I2 | Inconsistency | LOW | spec.md:L216-219 (FR-001); plan.md:L122-126 (Design 10); tasks.md:L138-139 (T012); `tooling/speckit/governance/classes.json`:L118 | FR-001 defines a pnpmfile as any path segment starting `.pnpmfile.` (any case, `.pnpmfile.cjs.js`, `.pnpmfile.cjs/index.js`), but the security review-routing patterns gain only `.pnpmfile.mjs` beside the existing `.pnpmfile.cjs`. The Node-resolution forms fail hygiene anyway, so nothing can land, but the two definitions of "a pnpmfile" drift. | Either note in plan Design 10 that routing covers only the default names because the rest fail hygiene, or add a glob such as `.pnpmfile.*` if the pattern syntax allows it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (tracked pnpmfile paths, R1/R2) | Yes | T001, T002, T004, T005 | Node-resolution forms and case in T001; fixture paths in T002 |
| FR-002 (workspace keys, any value, nested workspaces) | Yes | T001, T002, T004, T005 | Nested and not-YAML cases in T002 |
| FR-003 (scanned-text routes R6-R14) | Yes | T001, T004 | Every R-02 form in four place kinds |
| FR-004 (`--ignore-pnpmfile` no finding) | Yes | T001, T002 | |
| FR-005 (comments do not count) | Yes | T001 | |
| FR-006 (file, line, distinguishable message) | Yes | T001, T004 | Messages per contract; see C1 for the data-model citation |
| FR-007 (no allowance) | Yes | T002, T004 | Exceptions-file entry and environment variable cases |
| FR-008 (test-first) | Yes | T003, T007, T009, T011 | Red commit plus `red.sh` per phase; see U1 |
| FR-009 (one plant per route group) | Yes | T009, T010 | P1-P4 |
| FR-010 (spec 003 and docs/ci.md amended) | Yes | T013, T014 | |
| FR-011 (today's tree passes, no finding changes) | Yes | T002, T006, T015 | Scanned places hold no route token today (checked at analysis) |
| FR-012 (research recorded against bundled pnpm) | Yes | T001 | research.md R-01 exists; pin tripwire in T001 |
| FR-013 (gate checks before any pnpm command) | Yes | T007, T008, T010 | P1 self-deleting hook is the tamper proof |
| SC-001 (14 of 14 routes in tests) | Yes | T001, T002, T006 | R13 `cp` / redirect and `rm` cases, R14 `HOME` / `XDG_CONFIG_HOME` in T001 |
| SC-002 (L1-01 reproduction fails with gate command) | Yes | T002, T010 | Fixture lowering to 0; P1 through the gate command |
| SC-003 (zero findings today, ignore forms, comments) | Yes | T001, T006 | |
| SC-004 (plants fail with pattern; leg time bounded) | Yes | T010, T014 | Leg time recorded in T010, budgets row in T014 |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Age-override finding.line` (0 when unknown) | data-model.md:L24 | T004 | Cited only in T001 (test); no implementing-task citation (C1). Consistent. |
| `Age-override finding.message` (no setting value) | data-model.md:L24-25 | T004 | Cited only in T001 (test); no implementing-task citation (C1). Consistent. |
| `Hygiene plant.ciCommand` (node-first command, every plant) | data-model.md:L31-33 | T008, T010 | Cited only in T009 (test); no implementing-task citation (C2). T008 states the identical command. |
| `Hygiene plant.expectFailPattern` (no line number) | data-model.md:L34 | T010 | Cited only in T009 (test); no implementing-task citation (C2). T010 states "no line numbers". |
| Hook route (groups) | data-model.md:L5-18 | T001, T004, T005 | Grouping table, no field constraints; not applicable. |

**Constitution Alignment Issues:** none. VII (no absolute paths, fixtures in run-time temp dirs, findings never echo
values), VIII (a red commit alone per phase, `red.sh`), IX (operator decisions D1/D2 cited via the spec gate row; no
merge by agents) and X (`git commit -s`, conventional subjects in every commit task) are all reflected in tasks.md.
The red commits fail `pnpm test:scripts`, which runs inside the hygiene gate; that is the constitution's own red/green
model, and every green commit task (T006, T008, T010, T015) runs the tests before committing.

**Unmapped Tasks:** none. T003, T006 and T015 are commit-and-verify steps for their phases' mapped tasks.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 15
- Coverage %: 100 (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue: `/speckit-implement` is not blocked by this analysis.
- The two HIGH findings are citation gaps, not wrong behaviour: manually edit tasks.md to cite data-model.md
  `Age-override finding.line` / `.message` in T004 (C1) and `Hygiene plant.ciCommand` / `.expectFailPattern` in T008
  and T010 (C2). These should be fixed before the tasks gate.
- LOW improvements, optional: name `base.sh <N>` in the Tests preamble (U1); record #139 in plan.md Risks (U2); say
  in the Format section that a task can carry several story labels (I1); note in plan Design 10 why routing covers
  only the default names (I2).
