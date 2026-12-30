---
analyzed_at: 2026-12-30T22:34:08Z
input_digest: sha256:e6156c212a7683f9b2aed71c961231338a856713b1e947c2011482e4e8695b85
critical: 1
high: 0
medium: 1
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/031-mission-ui-on-ocelle` (spec.md, plan.md, tasks.md, data-model.md, contracts/, research.md,
quickstart.md), checked against `.specify/memory/constitution.md`, after commit `7f876883` (execution architecture
receipt 1 fixes ARCH-001 to ARCH-005, and the fifth analysis pass's I8 and U3). Extension hooks: `.specify/extensions.yml`
registers no `before_analyze` or `after_analyze` hook.

**Fixes from the previous report (commit `1056ee33`).** These are in place and agree across data-model, plan,
contracts and tasks:

- **I8 / ARCH-005:** a red is now compared with its parent commit, not with `load-baseline.md`. A test counts when it
  fails at the red and either does not fail at the parent, or fails there first on a different assertion. The parent
  is the scaffold commit for G1 (with `load-baseline.md` as its failures), the previous green for G2-G8, and the
  phase-2 head for P3. This is in data-model.md § Group red evidence (new fields `Parent commit` and
  `Parent failures`, L93-L108), plan § Evidence phase 2 and Complexity Tracking, `contracts/registration.md` L62-L64
  and L99-L101, the tasks header (L48-L50), § Checks between G1 and G6 (L231-L234), T024 and T053. The "that is"
  sentence the previous report flagged has been replaced.
- **U3 / ARCH-004:** T008 names `tooling/speckit/bin/story-suites.mjs` and the one line
  `export const BROWSER_SELECTS_SOURCE = false;`. Step 0 still checks 032's plan as merged. The placeholder is gone.
- **ARCH-001, ARCH-002:** scaffolds now hold only non-test paths, and the support modules and fixtures go in the
  first red of their phase. There is one shared `@ocelle` constant with `scripts/import-boundaries.test.mjs`. Both are
  consistent with the story tooling: `scripts/*.test.mjs` runs in the `node` suite, and test paths follow
  `test_pathspec` in `.specify/extensions/story/story-config.yml`.
- The renumbering (former T046 onward) is carried into plan § Analysis fixes, research § R7,
  `contracts/ocelle-mapping.md` § Listed changes and quickstart § 6. No stale task ID was found.

**Still open.** U4 (LOW) stays open: approvals.md still has only the spec and plan rows, because the tasks gate has
not run.

**New findings.** One CRITICAL. ARCH-003 (a) moved the two Svelte swaps into G8, but left the two tests that prove the
shell registers its own elements (the shell static guard T050 and the standalone test T051) in phase 3. There they
hold at their red and are declared regression checks. The shell's self-registration therefore lands in G8's green
with no test that failed first for it. One MEDIUM: the G8 red (T046) does not re-point several assertions and names
that the G8 green and the phase-3 guard depend on. Two LOW findings concern how red evidence and phase selection are
recorded.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C2 | Constitution Alignment | CRITICAL | tasks.md:L592-601 (T046), L605-614 (T048), L658-661 (phase 3 intro), L663-670 (T050), L675-680 (T051), L690-694 (T053); plan.md:L507 (ARCH-003 row), L596-601 (§ Evidence G8), L604-611 (§ Evidence phase 3), L770-778 (§ Phases phase 3); `contracts/registration.md`:L13-15 (rule 4), L103-107; constitution § VIII; `packages/mission-shell/src/ui/MissionShell.svelte:5` | Constitution VIII says "Behaviour changes start with a failing test committed on its own (red), then the implementation (green)." FR-013 requires each package to register every `ocelle-*` tag it renders, "without depending on another package's side-effect import". For mission-shell, that behaviour is added by G8's green (T048): the `@ocelle/elements` workspace link and the per-element imports in `ConnectionBanner.svelte` and `RefreshButton.svelte`. No test fails first for it. G8's red (T046) re-points `banners`, `refresh` and `props`, which mount the full shell through `test/shell/helpers.ts` → `src/ui/mount` → `MissionShell.svelte:5` `import '@moes-media/mission-ui'`. Since G1 and G2, mission-ui's elements import `ocelle-notice.js` and `ocelle-button.js`. So the "registered `ocelle-notice`" assertion passes after the green whether or not the Svelte components import anything. The only tests that pin the shell's own registration are the shell static guard (T050: "renders an `ocelle-*` tag without its per-element import") and `standalone-registration.test.ts` (T051). Both are added after the change, in phase 3. Both "hold at the red" and are declared regression checks in `red-P3.md` (T053). They never fail. Before ARCH-003, both lived in the same phase as the swaps and failed first. Option (a) of ARCH-003 in `architecture-1.json` moved "T049's banners and refresh reds, T051's component change" but not these tests. The operator's decision record says only "Move ConnectionBanner and RefreshButton swaps into phase 2 as G8". So no operator-approved VIII exception covers a self-registration behaviour without a red. (`tdd-check.sh 3` still passes on the layering cases, so the tooling does not catch this.) | Put the shell's registration proofs in G8's red so they fail before T048. One way: move T051 (`standalone-registration.test.ts` and the shell-local helper `test/shell/ocelle-registered.ts`) into T046's red. At G8's red it fails by assertion, because nothing registers `ocelle-notice` or `ocelle-button` without mission-ui. It needs no package, because the helper does not import `@ocelle/elements`. Move the shell static guard T050 (with its `retired-names.ts` copy and fixtures) there too. It fails on the `sk-notice` and `sk-button` tags in the two components. Then phase 3 keeps only the layering cases (T052) and the lint (T054), and `red-G8.md` lists them as the group's failing tests. Update plan § Evidence G8 and phase 3, § Phases, `contracts/registration.md`, and T046-T053. The alternative is a recorded operator exception to VIII with a sunset. That is the operator's decision, not an analysis fix. |
| U6 | Underspecification | MEDIUM | tasks.md:L592-601 (T046), L605-614 (T048), L663-670 (T050), L229-237 ("No green edits a test"); plan.md:L596-601, L763-767; `contracts/ocelle-mapping.md`:L18; `packages/mission-shell/test/shell/refresh.test.ts:33-34, :40-45`; `packages/mission-shell/test/shell/banners.test.ts:1, :57, :60, :62, :82`; `vendor/ocelle/elements/custom-elements.json` (`ocelle-button` `variant`, `size`; `ocelle-notice` `announce`, slots) | T046 names only the `refresh.test.ts` query and its `label`, and the `banners.test.ts` tone and host role. Other assertions on the swapped elements fail once T048 renders the Ocelle tags, and no green may edit a test. (1) `refresh.test.ts:33-34` expects `variant` `ghost` and `size` `sm`. `ocelle-button` takes only `primary`/`secondary`/`quiet` and `default`/`compact`, and the mapping record maps ghost → `quiet` and sm → `compact`. (2) `banners.test.ts:62` reads `notice.message`. `ocelle-notice` has no `message` property; its text is in the default slot (T025). (3) `banners.test.ts:60` expects `announce` to be `polite`/`assertive`. `ocelle-notice`'s `announce` is boolean, and D5 moves the politeness to the host role. (4) `banners.test.ts:1` (header comment), `:57` and `:82` (assertion messages) still name `sk-notice`. T050's shell retired-selector guard reads every `*.ts` under `test/` raw. Unless T046 rewords those lines, it fails at P3's red, against T050 and T053's "both guards pass on the real sources at the red". Also, the five `refresh: <name> has none` cases (`:40-45`) pass vacuously at the red once the query names `ocelle-button`. They are covered only by the existing positive control (`:71-77`), and T046 does not say to declare them regression checks in `red-G8.md`. | In T046 (and plan § Evidence G8), re-point every assertion on the swapped elements to the D5/D7 mapping: `variant="quiet"` and `size="compact"`, the default-slot text instead of `message`, and the host role instead of `announce`. Reword every `sk-notice`/`sk-button` name in the three shell test files, comments and messages included. Declare the `has none` cases regression checks in `red-G8.md`, citing the positive control at `refresh.test.ts:71-77`, as T028 did for `banners.test.ts:202`. |
| L13 | Inconsistency | LOW | data-model.md:L94 (`Group red evidence.Parent failures`, "for G1, `load-baseline.md`"); tasks.md:L186-191 (T009), L351-354 (T024); `.specify/extensions/story/story-config.yml` (node suite) | G1's parent failures are `load-baseline.md`, which T009 records from the `mission-ui` and `mission-shell` suites only. G1's red adds `scripts/import-boundaries.test.mjs`, so `red.sh 2 phase` also runs the `node` suite. A `*.test.mjs` that already fails at the scaffold commit would be "not among the parent failures" and would count as the red's. That is exactly the kind of test ARCH-005 meant to exclude. From G2 on, the parent run uses "the same story suites", so only G1 is affected. | Have T009 also record the `node` suite's failures (or state that it has none) at the phase-1 head. Or have T024 take G1's parent failures from a run of the same suites at the T017 scaffold commit. |
| L14 | Underspecification | LOW | tasks.md:L605-606 (T048 `pnpm-lock.yaml`), L217-221 (phase 2 independent test), L623-639 (T049), L799-800; plan.md:L554-555, L812; `tooling/speckit/bin/story-suites.mjs:26-38` (`SHARED_FILES` has `pnpm-lock.yaml`); `.specify/extensions/story/scripts/tdd-check.sh` header ("a changed shared input runs every suite", "No retry") | After ARCH-003, phase 2 changes the root `pnpm-lock.yaml` (G8, T048). `tdd-check.sh 2` selects suites once from base..HEAD, so it now runs every suite (`node`, `contract`, `cargo`, `mission-shell`, `mission-ui`) for each recorded red commit, the base and scaffold runs, and HEAD. Phase 2's independent test, T049 and the implementation strategy describe the head as green apart from D4-listed tests in the mission-ui and mission-shell suites. They do not say that `cargo` and `contract` are judged too, or that a cargo flake (#62, no retry) would appear as a non-D4 failure. | State in the phase-2 independent test (and T049) that the G8 lockfile change makes `tdd-check.sh 2` run every suite. Note that a non-D4 failure there, such as the #62 flake, goes to the operator's phase gate as usual. |
| U4 | Underspecification | LOW | approvals.md (spec and plan rows only); plan.md analysis-fix tables ("relayed by the orchestrator"); constitution § VIII, § Governance | Unchanged. The analysis and architecture decisions (C1 = a, I4 = a, I5 = a, I7 = a, I8/ARCH-005, ARCH-001 to ARCH-004 and the rest) are recorded only as "relayed by the orchestrator". The exception is ARCH-003, which `architecture-1-decision.md` records with the operator's id. VIII asks for operator decisions "with the operator's id", and Governance asks for an exception list (C1, #201, #202) in the pull request. The tasks gate has not run. | At the tasks gate, have the `record-gate.sh` note name C1 = a and the other analysis and architecture decisions. Carry C1, #201 and #202 into the pull request's exception list. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T003 | |
| FR-002 | Yes | T004 | |
| FR-003 | Yes | T005 | preview changes under the C1 = a exception, sunset #17 |
| FR-004 | Yes | T007, T039, T045, T059 | gaps #202, #201 |
| FR-005 | Yes | T006, T009, T049, T059 | |
| FR-006 | Yes | T025, T030, T033, T036, T039 | |
| FR-007 | Yes | T025, T027, T030 | E-29 in G2 |
| FR-008 | Yes | T040, T042 | |
| FR-009 | Yes | T043, T045 | breadcrumbs kept (#201) |
| FR-010 | Yes | T046, T048 | moved to G8 (ARCH-003 a); see U6 |
| FR-011 | Yes | T003, T030, T042, T045 | |
| FR-012 | Yes | T025, T030, T033, T036, T039 | |
| FR-013 | Yes | T015, T018, T025, T048, T050, T054 | shell self-registration lands without a red (C2) |
| FR-014 | Yes | T013, T023, T027, T031, T034, T037, T040, T043, T046, T049, T051 | |
| FR-015 | Yes | T020, T021, T027, T037, T043, T045 | |
| FR-016 | Yes | T006, T014, T020 | |
| FR-017 | Yes | T022, T026, T031, T034, T037, T040 | |
| FR-018 | Yes | T021, T023, T046, T051 | |
| FR-019 | Yes | T034, T036, T043, T045 | |
| FR-020 | Yes | T010, T048, T049, T059 | |
| FR-021 | Yes | T025, T030, T033, T036, T039, T042, T045, T048, T058 | |
| FR-022 | Yes | T030, T042, T045, T055, T056 | |
| FR-023 | Yes | T003, T056, T057 | |
| FR-024 | Yes | T059 | |
| FR-025 | Yes | T056, T059 | |
| FR-026 | Yes | T024, T029, T032, T035, T038, T041, T044, T047, T053, T055 | I8 fixed; G8 red does not cover the shell's self-registration (C2) |
| SC-001 | Yes | T002, T003, T004, T005, T007 | |
| SC-002 | Yes | T009, T049, T059 | |
| SC-003 | Yes | T058 | |
| SC-004 | Yes | T014, T020 | |
| SC-005 | Yes | T013, T018, T043, T046, T049, T051 | |
| SC-006 | Yes | T026, T034, T043 | |
| SC-007 | Yes | T007, T059 | |
| SC-008 | Yes | T019, T023, T027, T031, T040, T043 | |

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
| `Token gap record.Uses`, `.Effect`, `.Tests` | data-model.md:L58-60 | T010, T049 | covered; consistent |
| `Listed test.Handed to` | data-model.md:L74 | T049 | covered; consistent (#9) |
| `Group red evidence.Group` | data-model.md:L91 | T024, T053 (T029-T047 "as in T024") | covered; consistent (`P3` in T053) |
| `Group red evidence.Parent commit` | data-model.md:L93 | T024, T047, T053 | covered; consistent (scaffold, previous green, phase-2 head) |
| `Group red evidence.Parent failures` | data-model.md:L94 | T024, T053 | covered; consistent; G1's source omits the `node` suite (L13) |
| `Group red evidence.Failing tests` | data-model.md:L95, L98-108 | T024 | covered; consistent with the parent rule (I8 fixed) |
| `Group red evidence.Group's tests` | data-model.md:L96 | T024, T053 | covered; T053 declares the shell guards and standalone test regression checks, which C2 rejects |

**Constitution Alignment Issues:**

- **C2 (CRITICAL, VIII):** mission-shell's self-registration (FR-013, US4) lands in G8's green (T048), but its only
  proofs, the shell static guard (T050) and the standalone test (T051), are added afterwards in phase 3 and never
  fail. The full-shell tests of G8's red pass through mission-ui's registration (`MissionShell.svelte:5`). The
  operator's ARCH-003 decision moved the swaps, not the tests, and records no VIII exception.
- C1 (VIII) is an operator-approved exception with a stated sunset (#17). #201 and #202 are V exceptions with issue
  sunsets. ARCH-001 to ARCH-005 widen no exception, and I8/ARCH-005 makes the per-group red evidence sound.
- U4 (the operator's id on the relayed decisions, the pull request's exception list) is still to be done at the tasks
  gate.

**Unmapped Tasks:** none. T001, T011 and T017 are evidence and commit tasks under FR-026 and FR-005.

**Metrics:**

- Total Requirements: 34 (26 FR, 8 SC)
- Total Tasks: 59 (T001-T059)
- Coverage: 100% (34 of 34 requirements with at least one task)
- Ambiguity Count: 0 (T008's placeholder is resolved)
- Duplication Count: 0
- Critical Issues Count: 1

## Next Actions

- **C2 must be resolved before `/speckit-implement` reaches G8.** It does not block phase 1 or G1-G7, but it does
  block the tasks as written. The option that needs no operator exception: move T051 (standalone test and shell-local
  helper) and T050 (shell static guard, retired-names copy, fixtures) into G8's red (T046/T047), so they fail before
  T048. Phase 3 then keeps only T052-T054. Edit plan § Evidence (G8, phase 3), § Phases, the ARCH-003 row,
  `contracts/registration.md` (guards, rule 4) and tasks T046-T054. Otherwise, take it to the operator as a VIII
  exception with a sunset. Then rerun `/speckit-squad-analyze`.
- U6 (MEDIUM): in T046, re-point `refresh.test.ts:33-34` (`quiet`, `compact`) and `banners.test.ts:60,62` (host role,
  default-slot text). Reword every `sk-notice`/`sk-button` name in the shell test files, comments and messages
  included. Declare the `has none` cases regression checks against the `:71-77` positive control.
- L13, L14 (LOW): record the `node` suite in G1's parent failures. State that phase 2's tdd-check runs every suite
  because of G8's lockfile change.
- U4 (LOW): name the analysis and architecture decisions, with the operator's id, in the tasks-gate note. Carry C1,
  #201 and #202 into the pull request's exception list.
