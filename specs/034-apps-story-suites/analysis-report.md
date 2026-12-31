---
analyzed_at: 2026-12-31T21:16:24Z
input_digest: sha256:fcacc88e9e55c0c7d8283f257e606e377b81810eb4500d7d943b02c97e94c8f4
critical: 0
high: 1
medium: 1
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `23957cfa`. That commit edits tasks.md only (T017, T021,
T025, T029, T038) to address the previous report (`accef027`, written against `96114e68`: 0 critical, 1 high,
0 medium, 2 low). Artifacts read: spec.md, plan.md, tasks.md, data-model.md, contracts/exit-mapping.md and
approvals.md, checked against constitution 1.2.0. The other inputs in the digest (research.md, quickstart.md,
contracts/selection.md, contracts/legs-record.md) are unchanged since the previous report. `.specify/extensions.yml`
registers no `before_analyze` or `after_analyze` hooks.

**State of the previous findings.**

- C1 is resolved as a citation. T025 no longer cites the undefined `suites["dashboard-web"].problems`. It records the
  script and coverage causes in `tools.typecheck` `T.problems`, which data-model.md L45 defines. T021 and T029 cite
  the same field, and T017 pins the not-a-workspace-member string. This is the previous report's second option.
  However, data-model.md was not amended to match it, so the tasks now contradict the closed vocabularies (I1 below).
- U3 is resolved. T038 states the two meanings of `"skipped"`, says that the log line tells them apart, and has the
  header and T046's docs say so.
- U2 is carried unchanged.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:L273-277 (T025: tsc check strings in dashboard-web's `tools.typecheck` `T.problems`), L210-212 (T017: `could not start: not a pnpm workspace package` in desktop's `tools.typecheck.problems`, "the vitest entry absent"), L239 (T021), L296 (T029); data-model.md:L45-48 ("svelte-check's entry is unchanged"), L55-64 ("Three closed vocabularies"; svelte-check "(unchanged)"; the check strings listed under **tsc**), L66-67 (`not a pnpm workspace package` is a *suite-level* cause), L39-40 (`suites.desktop` = `{exit, tools: {typecheck: T, vitest: V}}`); plan.md:L141-149 (D3: svelte-check vocabulary "unchanged", each vocabulary closed and pinned per string), L121-123 (D2: membership fails "before any tool runs") | The task-stated values contradict the data model's closed lists. (1) dashboard-web's typecheck entry is `tool: "svelte-check"`, but T025 records `could not start: no typecheck script`, `… differs from the runner's fixed command` and `… does not cover <relative path>` there. data-model.md and plan D3 list these strings only in the closed **tsc** vocabulary and declare svelte-check's entry and vocabulary unchanged. T025's reason ("they occur only in the new suites") keeps mission-shell unchanged (SC-003), but it is not in any design document. (2) T017 records the suite-level cause `not a pnpm workspace package` in desktop's tsc entry, although the string is in no tool vocabulary (L66). The T entry then describes a tool that never ran, and the data model gives no `exit`, `tool`, `files` or `outside` for that case. The vitest entry is also absent, which the `suites.desktop` shape (L39) does not allow. An implementer who follows plan D3's "pins each string of the three vocabularies" and the result-file shapes cannot satisfy T017 and T025 at the same time. `countBase` and FR-012 readers (T045) would read an entry the design does not define. | Amend the design, not the tasks: this is an orchestrator/operator decision, and implementation never edits data-model.md. In data-model.md "Run result file" and "Problem entry", and plan D3, state two things: (a) the typecheck check strings (script absent or differing, coverage) are recorded in the suite's `tools.typecheck.problems` whichever tool the suite uses, so svelte-check's *parser* vocabulary stays unchanged but its entry may carry them in `dashboard-web` only; (b) where a suite-level cause (membership) is recorded and what the `T` and `V` entries hold when no tool ran. For (b), either add `problems?: string[]` at suite level for `desktop`/`dashboard-web` or define the not-run tool entry. Then align T017/T021 with (b). |
| C2 | Coverage | MEDIUM | plan.md:L121-125 (D2 membership applies to both suites), L324-325 (`apps/dashboard/web` is not a workspace member until 017 adds it; "D2's membership check fails closed until then"); contracts/exit-mapping.md:L9 (root row covers `desktop` and `dashboard-web`); tasks.md:L270-283 (T025: no non-member case), L294-296 (T029: no workspace membership), L237-239 (T021 has it for desktop) | Workspace membership is pinned and implemented for `desktop` only (T017, T021). For `dashboard-web`, no runner case covers a manifest that is present but not a member, and T029 does not list the check. This is the case that applies on `main` today: `apps/*` does not match `apps/dashboard/web`. In addition, T023's fixture does not say that its `pnpm-workspace.yaml` lists `apps/dashboard/web`. Without that, every other T025 case would exit 2 for membership once the check is in place. | Add to T025 a non-member case → 2 with the membership problem, recorded where I1 (b) settles it. Add "workspace membership" to T029's list. State in T023 that the fixture workspace lists the stand-in package as a member. |
| U2 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing, "relayed by the orchestrator"); approvals.md (no merge-in row) | Carried from the previous report. T001 has an agent merge `origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, with no gate row in approvals.md. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Membership cause placement (I1) |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Check strings in the svelte-check entry (I1); membership not pinned (C2) |
| FR-004 integration tool | Yes | T025, T026, T029 | |
| FR-005 dormant e2e spec | Yes | T024, T025, T029 | |
| FR-006 test_pathspec | Yes | T016, T020, T024, T028 | |
| FR-007 shared fixtures | Yes | T016, T024, T028 | |
| FR-008 cargo scope, leg-only | Yes | T008, T012, T018, T032, T035, T038, T039 | |
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | `"skipped"` meanings now stated in T038 |
| FR-010 opt-in record | Yes | T032–T035, T039, T040 | |
| FR-011 FR-018 extension | Yes | T043, T045 | |
| FR-012 absent package | Yes | T042, T045 | |
| FR-013 problems[] | Yes | T002, T003, T005, T006, T015 | |
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | |
| FR-017 no absolute path | Yes | T017, T025, T035 | |
| FR-018 pins and mapping | Yes | T049 | |
| FR-019 not-run record | Yes | T010, T017, T018, T020–T022, T025 | |
| FR-020 e2e-faults inputs | Yes | T009, T012, T035 | |
| SC-001 every case tested | Yes | T017, T025, T026, T035, T042–T044 | |
| SC-002 never uncovered | Yes | T016, T024 | |
| SC-003 main unchanged | Yes | T002, T003, T017 | |
| SC-004 cost measured | Yes | T048 | |
| SC-005 016/017 checks answerable | Yes | T046, T049 | |
| SC-006 no CI change, no dependency | Yes | T049 (phase 6 Covers) | Constraint |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Selection output.`shared_only` | data-model.md:L18-19 | T012 (cites "Selection output") | Covered; invariant pinned by T011 |
| Selection output.`leg_inputs` | data-model.md:L20-23 | T012 | Covered |
| Runner environment.`STORY_TEST_SHARED_ONLY` | data-model.md:L31 | T022 (cited, newline-separated) | Covered |
| Runner environment.`STORY_TEST_LEG_INPUTS` | data-model.md:L32 | T039 (cited, JSON) | Covered |
| Runner environment.`STORY_TEST_LEGS` | data-model.md:L33 | T039 (cited, comma-separated, set even empty) | Covered |
| Runner environment.`STORY_TEST_LEG_ONLY` | data-model.md:L34 | T039 (cited); test T032 (cited) | Covered |
| Runner environment.`STORY_TEST_DESKTOP_TYPECHECK` | data-model.md:L35 | T022; test T018 (cited) | Covered |
| Run result.`suites.desktop` | data-model.md:L39 | T021 | Covered; T017's "vitest entry absent" is outside the shape (I1) |
| Run result.`suites["dashboard-web"]` | data-model.md:L39-40 | T029 | Covered |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L41-42 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L43-44 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L45 | T019, T021 (cited) | Covered |
| Run result.`T.suppressed` | data-model.md:L45-48 | T015, T019 | Covered |
| Run result.`T.problems` | data-model.md:L45, L55-67 | T021, T029 (cited); tests T017, T025 (cited) | Citation resolves; values contradict the closed svelte-check vocabulary and the suite-level classification (I1) |
| Run result.legs entry `prerequisites` | data-model.md:L49-50 | T038 (cited, keys and values match, both meanings of `"skipped"` stated); test T035 (cited) | Covered |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L51 | T038 | Covered |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L71-73 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered |

No unresolved field citation remains. The strings T017 and T025 pin match the closed forms of plan D3 and data-model
L62-67 word for word. I1 concerns the tool entry they are recorded in, not their text.

**Constitution Alignment Issues:** none. Every red commit (T004, T011, T018, T027, T037, T044) holds only
`tooling/speckit/test/**` and requires `"tests_only":true` (VIII). A check that did not run is never a pass: the
membership failure is 2 in T017, and C2 asks for the same pin for `dashboard-web`. Evidence is redacted and
worktree-relative (VII). `legs.json` is written by the orchestrator's script and denied to the implement role (IX).

**Unmapped Tasks:** none. T001 (Phase 0 prerequisite) maps to the spec's Sequencing note, and T040 (ocelle-run
step) maps to FR-010.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-020, SC-001 to SC-006)
- Total Tasks: 49 (T001 to T049)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- Resolve I1 (HIGH) before the tasks gate. It is a design amendment for the orchestrator and operator, because
  implementation never edits data-model.md or plan.md. Two sentences are enough:
  - data-model.md "Problem entry" (and plan D3): the typecheck check strings are recorded in the suite's
    `tools.typecheck.problems` whichever tool runs. svelte-check's parser vocabulary is unchanged, and its entry
    carries them in `dashboard-web` only.
  - data-model.md "Run result file": where a suite-level cause (membership) is recorded, and what the tool entries
    hold when no tool ran.
  - Then align T017 and T021 with the second sentence.
- C2 (MEDIUM): add a `dashboard-web` non-member case to T025, the membership check to T029, and the fixture's
  workspace membership to T023 (tasks.md edits).
- U2 (LOW): the orchestrator records the operator's merge-in decision with `record-gate.sh` before T001.
- Then re-run `/speckit-squad-analyze`. Any edit to spec, plan, design or tasks makes this report stale.
