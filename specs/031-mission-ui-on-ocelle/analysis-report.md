---
analyzed_at: 2026-12-30T22:45:29Z
input_digest: sha256:f7f6560e578b13583a7904341446d1a53bc7b76b8ae4808d6c1e5838b271f6b8
critical: 0
high: 0
medium: 1
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/031-mission-ui-on-ocelle` (spec.md, plan.md, tasks.md, data-model.md, contracts/, research.md,
quickstart.md), checked against `.specify/memory/constitution.md`, after commit `a4fb43cf`. That commit applies the
sixth analysis pass's C2, U6, L13 and L14. Extension hooks: `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook.

**Fixes from the previous report (commit `3f28f866`).** These are in place and agree across data-model, plan,
contracts and tasks:

- **C2 (constitution VIII), resolved:** the shell static guard (`test/logic/ocelle-registration.test.ts`, with
  `test/support/retired-names.ts` and the planted registration fixtures) and the standalone registration test (with
  `test/shell/ocelle-registered.ts`) are now in G8's red (T047, committed with T046 by T048). They come before G8's
  green (T049). The fail-first claims were checked against the code:
  - `packages/mission-shell/test/setup/browser.ts` imports nothing.
  - `ConnectionBanner.svelte` and `RefreshButton.svelte` import only types and `./copy`, so nothing registers
    `ocelle-notice` or `ocelle-button` for the standalone test at the red.
  - The two components render `sk-notice` (`ConnectionBanner.svelte:22`) and `sk-button` (`RefreshButton.svelte:12`).
    Both names are retired at G1 and G2, so the static guard fails on them at the red.
  - No other shell source renders a retired library tag. `sk-shell-tree` and the `sk-*-screen` tags are Studio
    elements.

  Plan (D2, § Evidence G8 and phase 3, § Phases, F2, the C2 row), `contracts/registration.md` (rule 4, "When the shell
  proofs land") and data-model.md § Group red evidence all say the same.
- **U6:** T046 makes these changes in the three shell test files:
  - `refresh.test.ts:33-34` expects `quiet` and `compact`.
  - `banners.test.ts:60` checks the host role, and `:62` checks the default-slot text.
  - Every `sk-notice` and `sk-button` name is reworded, `:1`, `:57` and `:82` included.
  - The five `refresh: <name> has none` cases (`:40-45`) are declared regression checks against `:72-78`. Those lines
    match the code.
- **L13:** T009 records the `node` suite in its own section of `load-baseline.md`. T024 and data-model.md
  `Group red evidence.Parent failures` read that section, or take the failures from a run at the scaffold commit for a
  suite the baseline does not cover.
- **L14:** these places now state that G8's `pnpm-lock.yaml` change makes `tdd-check.sh 2` run every suite, and that a
  non-D4 failure goes to the operator's phase gate: the phase-2 independent test, T050, the implementation strategy and
  plan § Evidence phase 2.
- Renumbering: research.md, quickstart.md, spec.md and `contracts/ocelle-mapping.md` cite no renumbered task.
  `contracts/registration.md` L102 cites T050. In plan.md, the I1, E1-E4 and C2 rows are updated. Two older plan rows
  were missed (L15 below).

**Still open.** U4 (LOW) is unchanged, because the tasks gate has not run.

**New findings.** There are no CRITICAL or HIGH findings.
- One MEDIUM (U7): T046 re-points the `banners.test.ts` `notices` query, so two banners tests that assert no notice
  will pass vacuously at G8's red. Data-model.md and T048 say "only" the other cases are regression checks, so these
  two are left undeclared.
- One LOW (L15): two plan rows still cite the old phase-2 close task number.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U7 | Underspecification | MEDIUM | tasks.md:L619-648 (T046, banners bullet), L673-679 (T048); data-model.md:L112-117 ("Only the static guard's planted-fixture rejections and the `refresh: <name> has none` cases are regression checks there"); plan.md:L616-620 (§ Evidence G8); `packages/mission-shell/test/shell/banners.test.ts:53` (`notices` query), `:139-144`, `:216-226` | T046 re-points the shared query `notices` (`:53`) from `sk-notice` to `ocelle-notice`. Most banners tests call `expectNotice` first, so they fail at the red. Two do not. (1) `positive control: the same mount without a refusal shows no notice` (`:139-144`) asserts only `notices(harness).length` is 0. That holds at the red, because no `ocelle-notice` exists before G8's green. This is the same vacuous negative as the `refresh: <name> has none` cases T046 declares. (2) `A1: a plain read failure with no banner…` (`:216-226`) filters `notices` to 0 (`:221`). Its Retry query names `ocelle-button` since G2 (T028), so the test passes at G7's green and at the red. Both tests change through the re-pointed query. Data-model.md and T048 allow no regression checks in `red-G8.md` other than the guard's planted fixtures and the `has none` cases. By data-model § Group red evidence ("each must appear among the failing tests, or be declared a regression check"), a reviewer would then reject G8's red. If the reviewer counts these as unchanged instead, they stay vacuous with no positive control named. | In T046 and T048 (and plan § Evidence G8), declare `banners.test.ts:139` a regression check in `red-G8.md`. Its positive control is the B3 test at `:121-137` (`expectNotice` for live-updates-off), which fails at the red. Declare `:216` a regression check too, citing the same control for its `no banner` count. Change data-model.md L115-117 so the "Only …" sentence lists these two cases, or say "vacuous negatives on the re-pointed queries, each paired with a positive control that fails at the red". |
| L15 | Inconsistency | LOW | plan.md:L471 (I4 row, "tasks T030, T039, T042, T045, T049, T055, T056"), L485 (U5 row, "… T040, T043, T049"); tasks.md:L23 (U5 list now ends T050), L680 (T049 = G8 green), L700 (T050 = phase-2 close) | The C2 renumbering moved the phase-2 close (token gaps and helper coverage) from T049 to T050. T049 is now G8's green. The tasks header's U5 list and plan's I1 and E1-E4 rows were updated to T050. The I4 and U5 rows of plan § Analysis fixes still cite T049, which now points at G8's green. That task does not complete token gaps or check the helpers at `G7`. | Change T049 to T050 in plan.md L471 and L485. |
| U4 | Underspecification | LOW | approvals.md (spec and plan rows only); plan.md analysis-fix tables ("relayed by the orchestrator"); constitution § VIII, § Governance | Unchanged. The analysis and architecture decisions are recorded only as "relayed by the orchestrator": C1 = a, I4 = a, I5 = a, I7 = a, I8/ARCH-005, ARCH-001 to ARCH-004, C2 = a and the rest. The exception is ARCH-003, which `architecture-1-decision.md` records with the operator's id. VIII asks for operator decisions "with the operator's id". Governance asks for an exception list (C1, #201, #202) in the pull request. The tasks gate has not run. | At the tasks gate, have the `record-gate.sh` note name C1 = a, C2 = a and the other analysis and architecture decisions. Carry C1, #201 and #202 into the pull request's exception list. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T003 | |
| FR-002 | Yes | T004 | |
| FR-003 | Yes | T005 | preview changes under the C1 = a exception, sunset #17 |
| FR-004 | Yes | T007, T039, T045, T059 | gaps #202, #201 |
| FR-005 | Yes | T006, T009, T050, T059 | |
| FR-006 | Yes | T025, T030, T033, T036, T039 | |
| FR-007 | Yes | T025, T027, T030 | E-29 in G2 |
| FR-008 | Yes | T040, T042 | |
| FR-009 | Yes | T043, T045 | breadcrumbs kept (#201) |
| FR-010 | Yes | T046, T049 | G8 (ARCH-003 a) |
| FR-011 | Yes | T003, T030, T042, T045 | |
| FR-012 | Yes | T025, T030, T033, T036, T039 | |
| FR-013 | Yes | T015, T018, T025, T047, T049, T054 | shell self-registration proven by T047 at G8's red (C2 fixed) |
| FR-014 | Yes | T013, T023, T027, T031, T034, T037, T040, T043, T046, T047, T050 | |
| FR-015 | Yes | T020, T021, T027, T037, T043, T045 | |
| FR-016 | Yes | T006, T014, T020 | |
| FR-017 | Yes | T022, T026, T031, T034, T037, T040 | |
| FR-018 | Yes | T021, T023, T046, T047, T051 | |
| FR-019 | Yes | T034, T036, T043, T045 | |
| FR-020 | Yes | T010, T049, T050, T059 | |
| FR-021 | Yes | T025, T030, T033, T036, T039, T042, T045, T049, T058 | |
| FR-022 | Yes | T030, T042, T045, T055, T056 | |
| FR-023 | Yes | T003, T056, T057 | |
| FR-024 | Yes | T059 | |
| FR-025 | Yes | T056, T059 | |
| FR-026 | Yes | T024, T029, T032, T035, T038, T041, T044, T048, T053, T055 | G8 red evidence; see U7 |
| SC-001 | Yes | T002, T003, T004, T005, T007 | |
| SC-002 | Yes | T009, T050, T059 | |
| SC-003 | Yes | T058 | |
| SC-004 | Yes | T014, T020 | |
| SC-005 | Yes | T013, T018, T043, T046, T047, T050 | |
| SC-006 | Yes | T026, T034, T043 | |
| SC-007 | Yes | T007, T059 | |
| SC-008 | Yes | T019, T023, T027, T031, T040, T043, T046, T051 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Mapping record entry.Decision` | data-model.md:L12 | T058 | covered; consistent with spec US6 scenario 2 |
| `Event decision.Event` | data-model.md:L23 | T025, T058 | covered; consistent |
| `Event decision.Studio use` | data-model.md:L24 | T025, T058 | covered; consistent |
| `Event decision.Decision` | data-model.md:L25 | T025, T058 | covered; consistent |
| `Listed change.Fork` | data-model.md:L36 | T036, T045 | covered; consistent |
| `Listed change.New red test` | data-model.md:L35 | T036, T045 | covered; consistent |
| `Rewrite row.New observable` | data-model.md:L46 | T058 | covered; consistent |
| `Token gap record.Id` | data-model.md:L56 | T010 | covered; consistent |
| `Token gap record.--sk-* name` | data-model.md:L57 | T010 | covered; consistent |
| `Token gap record.Uses`, `.Effect`, `.Tests` | data-model.md:L58-60 | T010, T050 | covered; consistent |
| `Listed test.Handed to` | data-model.md:L74 | T050 | covered; consistent (#9) |
| `Group red evidence.Group` | data-model.md:L93 | T024, T053 (T029-T048 "as in T024") | covered; consistent (`P3` in T053) |
| `Group red evidence.Parent commit` | data-model.md:L95 | T024, T048, T053 | covered; consistent (scaffold, previous green, phase-2 head) |
| `Group red evidence.Parent failures` | data-model.md:L96 | T024, T053 | covered; consistent; G1 now includes the `node` section (L13 fixed) |
| `Group red evidence.Failing tests` | data-model.md:L97 | T024, T048 | covered; consistent; G8 lists the static guard's real-source cases and the standalone test (C2 fixed) |
| `Group red evidence.Group's tests` | data-model.md:L98 | T024, T048, T053 | covered; G8's declared regression checks omit two vacuous banners negatives (U7) |

**Constitution Alignment Issues:**

- None open as CRITICAL. C2 is resolved. mission-shell's self-registration (FR-013, US4) now has two tests in G8's red
  that fail first, the shell static guard and the standalone test, before G8's green (T049). That satisfies VIII.
- C1 (VIII) is an operator-approved exception with a stated sunset (#17). #201 and #202 are V exceptions with issue
  sunsets. ARCH-001 to ARCH-005 and C2 = a widen no exception.
- U4 is still to be done at the tasks gate: the operator's id on the relayed decisions, and the pull request's
  exception list.

**Unmapped Tasks:** none. T001, T011 and T017 are evidence and commit tasks under FR-026 and FR-005.

**Metrics:**

- Total Requirements: 34 (26 FR, 8 SC)
- Total Tasks: 59 (T001-T059)
- Coverage: 100% (34 of 34 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH findings. The tasks can go to the tasks gate. U7 should be fixed before `/speckit-implement`
  reaches G8 (T046-T048), so the reviewer does not reject G8's red. It does not block phase 1 or G1-G7.
- U7 (MEDIUM): in T046 and T048 and plan § Evidence G8, declare `banners.test.ts:139` and `:216` regression checks in
  `red-G8.md`, against the B3 positive control `:121-137`. Widen data-model.md's "Only …" sentence (L115-117) to
  match. Edit tasks.md, plan.md and data-model.md by hand, then rerun `/speckit-squad-analyze`.
- L15 (LOW): change T049 to T050 in the plan's I4 and U5 rows (plan.md L471, L485).
- U4 (LOW): name the analysis and architecture decisions, C2 = a included, with the operator's id in the tasks-gate
  note. Carry C1, #201 and #202 into the pull request's exception list.
