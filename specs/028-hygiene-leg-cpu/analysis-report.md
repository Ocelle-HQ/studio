---
analyzed_at: 2026-12-29T21:38:18Z
input_digest: sha256:62f4b39296603b64e4acfd0f5f354b8cc17738919a92651785bdd65c2434728c
critical: 0
high: 0
medium: 1
low: 10
coverage: 100
---

## Specification Analysis Report

Feature: `specs/028-hygiene-leg-cpu`. Artifacts: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md, contracts/equivalence-cli.md, contracts/test-inventory-cli.md. Constitution 1.1.0. No
`before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

This run comes after the merge of `main` 31f51699 (PR #178 and mission 005) in ca306db5, and after ab5169d8, which
amended spec.md, plan.md, research.md, data-model.md and tasks.md. The previous report had digest
`sha256:2510fbca…`. The amendment re-baselines the mission on `main` 31f51699: 30 plants, 28 of them refused by the
scanner; the `crate-names.mjs` anchored lines are kept in `rules.mjs` and `hygiene.test.mjs`; `old-crate-name` must
fire in a run-time fixture; and the SC-003 baseline is CI run 52614443800, attempts 1 and 2, with PR #178 kept as a
reference. These facts were checked against the repository:

- `gates/plants/hygiene/plant.json` has 30 entries.
- `scripts/hygiene/crate-names.mjs` `EXCLUDED` item 4 anchors `rules.mjs` (the comment holding "the listbox example
  names three folders (" and its `linePattern` line) and `hygiene.test.mjs` L204-205. These match FR-014, plan D2 and
  D9, and T014, T015 and T024.
- `crate-names.mjs` emits through `const RULE = 'old-crate-name'` (L8), as plan D6 says.
- The baseline CI figures are the same in spec Background, SC-003, plan D11, data-model `main_ci`, T011 and T030
  (397 149 ms / 311 234 ms; sums 1 564 161 ms / 1 220 909 ms).

The amendment brings in one new MEDIUM finding (U3) and four new LOW findings. The six LOW findings of the previous
report are still open.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U3 | Underspecification | MEDIUM | spec.md:L258-262 (FR-014), L188-189 (Edge Cases); plan.md:L256-264 (D9 step 3); tasks.md:L193-200 (T024); scripts/hygiene/crate-names.mjs:L112-116 (`EXCLUDED` item 7, whole-file); scripts/hygiene/crate-names.test.mjs:L258 | Phase 2 may move tests out of the `scripts/hygiene` directory suite (D9, T024), and every moved test keeps its name (FR-012). The test name at `crate-names.test.mjs` L258 holds the old crate name literally. It is exempt only through the whole-file exclusion item 7, which names `scripts/hygiene/crate-names.test.mjs`. Checked: `crateNameFindings('tooling/speckit/test/moved.test.mjs', <that file>)` returns 1 finding (line 258). So moving that test anywhere else trips `old-crate-name`, and FR-001 forbids widening the exclusion. FR-014 and T024 pin only the `hygiene.test.mjs` anchors. The rule that path-scoped exemptions pin a test to its file is stated nowhere. The T029 gates would catch it, but only after the work is done. | Extend FR-014, plan D9 step 3 and T024: tests in `scripts/hygiene/crate-names.test.mjs` stay in that file. More generally, a test whose text relies on a path-scoped exemption (crate-names `EXCLUDED`, `ALLOW_LIST`, `RULE_EXCEPTIONS`) does not move. |
| I5 | Inconsistency | LOW | spec.md:L82-83 (US1), L44-46 (Background) | US1 says the scanner "runs about 28 times per leg" and that a saved CPU second "is saved about 28 times". The re-baselined Background says it runs in 30 of the 31 runs: the clean run, the 28 plants it refuses, and `plant-hygiene-node-test`. | Change US1 to "about 30 times" (or "30 of the 31 runs"). |
| I6 | Inconsistency | LOW | plan.md:L32 (Technical Context); contracts/equivalence-cli.md:L13-15 | The plan says "the scanner keeps its one dependency (`yaml`)", and the contract links `node_modules` "so the baseline scanner loads `yaml`". Checked: the D1 module set at HEAD is `check-hygiene.mjs`, `rules.mjs`, `crate-names.mjs`, `cargo-pins.mjs`, `licence.mjs`, `rust-toolchain.mjs`, `vendor/integrity.mjs`, `supply-chain/exceptions.mjs` and `supply-chain/workspace.mjs`. All of them import only `node:` built-ins and each other. The link does no harm, but the stated reason is wrong. | Reword: the scanner has no package dependency. Keep the `node_modules` link only if a fixture or a tool needs it, or drop it. |
| U4 | Underspecification | LOW | data-model.md:L96 (`leg.json.ci[]`), L39 (`main_ci`); plan.md:L289-293 (D11); tasks.md:L224-233 (T030) | `ci[]` requires both runs to be "`completed`, not cancelled" and records `conclusion`, but no `conclusion` value is required. "Completed" is a run status, not a conclusion. A failed leg run could be recorded as an SC-003 measurement. The baseline `main_ci` runs are both `success`. | Require `conclusion: "success"` for both `ci[]` entries in data-model.md and T030, like the baseline. |
| U5 | Underspecification | LOW | tasks.md:L118-124 (T013); plan.md:L136-144 (D4), L159-162; reviews/execution/architecture-2.json (ARCH-002, note) | `equivalence-fixtures.test.mjs` stays in `test:scripts` permanently. It asserts against `evidence/baseline.json` of this mission and against an expected file that "nothing later may rewrite". After the mission, any intended change to a rule or a finding text, or a new rule id, fails it. No re-recording procedure is documented in any task. This is the same as architecture note ARCH-002, which is still open. | Document the re-recording (`record --baseline <rev> --force`, with a new baseline record) in `docs/hygiene.md` within a phase 1 task, or bind the test to the expected file's own `baseline` block. |
| I1 | Inconsistency | LOW | spec.md:L158-159 (US3 AS1), L272-273 (FR-016); plan.md:L289-293 (D11); quickstart.md:L53-56; tasks.md:L224-233 (T030) | T030 defines "final head" as the last phase 2 commit that changes anything but `evidence/leg.json`. FR-016, plan D11 and quickstart still say "the mission's final head" or "with no new commit" without that definition. Read literally, the final head is the later commit that records the evidence. Unchanged. | Carry T030's definition into FR-016 (or plan D11) and quickstart "Mission (CI)". |
| A1 | Ambiguity | LOW | spec.md:L296-297 (SC-002), L243-244 (FR-011), L134-135 (US2 AS4) | SC-002 says the operator sets the target "from the phase 2 re-measurement (FR-011)". FR-011 is the measurement at the phase 1 head, before any test moves. Elsewhere "re-measurement" (FR-015) means the measurement after the change. Tasks read it as FR-011 (T022). Unchanged. | Reword SC-002 to "from the FR-011 measurement at the phase 1 head". |
| A2 | Ambiguity | LOW | spec.md:L286-287 (Key Entities, Leg measurement); data-model.md:L93 (`leg.json.local[]` label) | The spec's leg measurement includes one "at the baseline", and data-model.md offers the label `phase-1-base`, but no task records a local leg at the baseline. The baseline exists only as CI figures (`main_ci`, `pr178_ci`, T011). Research has a local re-check at 31f51699, but only as research. Unchanged. | Drop `phase-1-base`, or add the local baseline leg to a task. |
| F2 | Inconsistency | LOW | tasks.md:L114-117 (T012), L118-124 (T013) | T012 says to commit the expected file "together with T011 and T013 and nothing else". T013 also edits `scripts/hygiene/index.js`, which a literal reading of "nothing else" excludes. Unchanged. | Say "T011, T013 and its `index.js` import". |
| F4 | Inconsistency | LOW | data-model.md:L21-31 (Diff check), L54 (`equivalence.json.diff_check`), L67 (validation); tasks.md:L159-163 (T019) | The shared Diff check shape has exactly `base`, `head`, `checks[]` and `ok`. `equivalence.json.diff_check` adds `expected_file_commits` "plus" the checks, and the validation reads `diff_check.expected_file_commits == 1`. It is unclear whether this is a `checks[]` item or a sibling of `ok`. If it is a sibling, `ok` can be `true` while the one-commit rule fails. Unchanged. | Make it a `checks[]` item (`item: "expected-file-commits"`, `result: pass`), or list it as an extra top-level field and require `ok` to include it. |
| D1 | Duplication | LOW | tasks.md:L170-172 (T021), L212-214 (T028); data-model.md:L93-95 | T021 measures the phase 1 head's `test:scripts` (5 runs) and pooled leg (7 runs). T028 measures the same head again, alternating with phase 2. Both write `leg.json` `test_scripts[]` and `local[]` entries labelled `phase-1-head`, and nothing says which runs feed `sc007`. Unchanged. | State that `sc007` uses only T028's alternating runs and that T021 records context, or drop the overlap. |

### Coverage Summary Table

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T019, T024, T025, T029 | Diff checks for phase 1 and phase 2; U3 for moving tests under path-scoped exemptions |
| FR-002 | Yes | T010, T019, T025, T029 | |
| FR-003 | Yes | T001-T005 | Phase 2 uses the `no-behaviour` exemption (T023) |
| FR-004 | Yes | T007, T013 | `old-crate-name` fixture via D6 extraction (T007) |
| FR-005 | Yes | T013, T014, T015, T016 | |
| FR-006 | Yes | T008, T016 | Every plant (30 at the baseline) |
| FR-007 | Yes | T002, T008, T016 | |
| FR-008 | Yes | T010, T013, T016 | Fixture part in `test:scripts`; the full compare stays out of `ciCommand` |
| FR-009 | Yes | T017 | |
| FR-010 | Yes | T018 | Contract leg at `--jobs 1` |
| FR-011 | Yes | T020, T022 | |
| FR-012 | Yes | T003, T009, T020, T026 | |
| FR-013 | Yes | T004, T010, T013, T025 | |
| FR-014 | Yes | T024, T029 | Both anchors in `hygiene.test.mjs`; `crate-names.test.mjs` not pinned (U3) |
| FR-015 | Yes | T021, T027, T028, T029 | T018, T021 and T028 on one machine |
| FR-016 | Yes | T030 | Final head defined only in T030 (I1) |
| SC-001 | Yes | T017 | |
| SC-002 | Yes | T022, T027 | Operator sets the target between phases |
| SC-003 | Yes | T011, T030 | Baseline `main_ci` at 31f51699; `conclusion` not required (U4) |
| SC-004 | Yes | T016 | |
| SC-005 | Yes | T026 | |
| SC-006 | Yes | T019, T029 | Placement of `expected_file_commits` unclear (F4) |
| SC-007 | Yes | T021, T028 | Which runs feed `sc007` is unclear (D1) |

### Constrained-Field Coverage

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Machine.cpus`, `.model`, `.node`, `.timer`, `.where` | data-model.md:L11-19 | T017, T018, T021, T022, T027, T028, T030 | Cited in the tasks preamble (tasks.md:L24-26); consistent |
| Diff check `base`, `head`, `checks[]`, `ok` | data-model.md:L21-31 | T019, T029 | Cited; consistent |
| `baseline.json.revision`, `.scanner` | data-model.md:L37-38 | T011 | Cited; consistent |
| `baseline.json.main_ci` | data-model.md:L39 | T011, T030 | Cited; run 52614443800, attempts 1 and 2, job ids and figures match spec Background, SC-003 and plan D11 |
| `baseline.json.pr178_ci` | data-model.md:L40 | T011, T030 | Cited; kept as a reference; consistent |
| `equivalence.json.scanners` (`control.emitter`, `*.blobs`) | data-model.md:L48 | T002, T008 | Cited; consistent |
| `equivalence.json.env` | data-model.md:L49 | T008 | Cited; "no OS username" consistent |
| `equivalence.json.cases[]` (`expected_exit`) | data-model.md:L50, L56-57 | T008 | Cited; consistent |
| `equivalence.json.scanner_refused` | data-model.md:L51, L62-63 | T008 | Cited; 28 at the baseline matches spec Background |
| `equivalence.json.differences` | data-model.md:L52 | T008, T016 | Cited; `0` consistent |
| `equivalence.json.control` | data-model.md:L53 | T008, T016 | Cited; exit 1 consistent |
| `equivalence.json.diff_check` (`expected_file_commits == 1`) | data-model.md:L54, L67 | T019 | Cited; placement unclear (F4) |
| `equivalence-expected.json.baseline` | data-model.md:L73 | T012, T013 | Cited; consistent |
| `equivalence-expected.json.in_process[]` | data-model.md:L74 | T012, T013 | Cited; consistent |
| `equivalence-expected.json.cli[]` | data-model.md:L75 | T012, T013 | Cited; consistent |
| `cpu.json.scan` (`reduction ≥ 0.40`, every run exit 0, zero count) | data-model.md:L86 | T017 | Cited; consistent |
| `cpu.json.new_tests_cost` (≥ 5 runs, `median_cpu_s ≤ 5`) | data-model.md:L87 | T017 | Cited by "per data-model.md `cpu.json`" together with D6's bound; values consistent |
| `leg.json.local[]` (`label`, `gate` enums, ≥ 7 runs per SC-007 head) | data-model.md:L93 | T018, T021, T028, T029, T030 | Cited; `phase-1-base` never produced (A2) |
| `leg.json.test_scripts[]` (≥ 5 runs per SC-007 head) | data-model.md:L94 | T021, T028 | Cited; consistent |
| `leg.json.sc007` (`verdict` enum) | data-model.md:L95 | T028 | Cited; consistent |
| `leg.json.ci[]` | data-model.md:L96 | T030 | Cited; same run, attempts differing; `conclusion` value not required (U4) |
| `leg.json.diff_check` | data-model.md:L97 | T029 | Cited; allowed set and forbidden paths match T029 |
| `leg.json.sc003` (`improvement_vs_baseline_s` against `main_ci`, `floor_s`, `floor_inputs`) | data-model.md:L98 | T030 | Cited; baseline reference matches T030 |
| `phase-2-*.json.files[]` (`kind` enum), `.slowest` | data-model.md:L105-106 | T022, T027 | Cited; consistent |
| `phase-2-*.json.target_s` (only in `after`) | data-model.md:L107 | T022, T027 | Cited; consistent |
| `test-inventory-*.txt` (byte order, duplicates kept, `count:` = `# tests`) | data-model.md:L109-114 | T003, T020, T026 | Cited; consistent |

No constraint stated in a task contradicts data-model.md.

### Constitution Alignment Issues

None found in the artifacts.

- VII: fixtures are built at run time, including the `old-crate-name` value (plan D6). Evidence is redacted (D12,
  T016). The OS username is never recorded (T002, T013).
- VIII: phase 1 has a tests-only red commit (T005). Phase 2 records `tdd-exempt.md` kind `no-behaviour` (T023) for
  the reviewer to judge.
- IX: the targets are the operator's. The re-baseline rests on "operator decision (a), 2026-12-29, relayed by
  orchestrator session_01PdRUzLLMTUsYhrGHpfXHck" (spec Background and SC-003, plan D11, data-model `main_ci`). The
  newest spec, plan and tasks approvals in `approvals.md` were recorded at heads before ab5169d8. The amended
  artifacts therefore still need operator re-approval, and that is where VIII's "operator decisions with the
  operator's id" gets recorded. This is a gate step, not a conflict in the artifacts.
- X: commits are signed off and use conventional subjects (tasks preamble).

### Unmapped Tasks

None. T005 (the red commit) and T023 (the `tdd-exempt.md` record) support FR-003 and constitution VIII.

### Metrics

- Total Requirements: 23 (16 FR, 7 SC)
- Total Tasks: 30
- Coverage % (requirements with >= 1 task): 100
- Ambiguity Count: 2
- Duplication Count: 1
- Critical Issues Count: 0

### Next Actions

- There are no CRITICAL or HIGH findings. Before `/speckit-implement`, the operator re-approves the amended spec,
  plan and tasks, recording decision (a) with the operator id.
- MEDIUM (fix before phase 2 starts, preferably now):
  - U3: pin the tests of `scripts/hygiene/crate-names.test.mjs` (and any test that relies on a path-scoped
    exemption) to their file in FR-014, plan D9 and T024. These are spec, plan and tasks edits.
- LOW (optional improvements):
  - I5: "about 28 times" in US1 becomes 30.
  - I6: drop the `yaml` dependency claim in plan Technical Context and the contract.
  - U4: require `conclusion: "success"` for `leg.json.ci[]`.
  - U5 (ARCH-002): document re-recording of the expected file.
  - I1, A1, A2, F2, F4, D1: as in the previous report.
- After any edit to spec, plan, data-model or tasks, re-run `/speckit-squad-analyze` so the report's `input_digest`
  stays current.
