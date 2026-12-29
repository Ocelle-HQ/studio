---
analyzed_at: 2026-12-29T01:16:16Z
input_digest: sha256:2510fbca01b0ee95ff6deaec7acca1e24ae115ff799a5ebd6094e93b63456262
critical: 0
high: 0
medium: 0
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/028-hygiene-leg-cpu`. Artifacts: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md, contracts/equivalence-cli.md, contracts/test-inventory-cli.md. Constitution 1.1.0. No
`before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

This run follows commits 7707e58f..282818f5, which changed spec.md, plan.md, data-model.md, quickstart.md and tasks.md
after the previous report (digest `sha256:64b05ba5…`). The following findings are resolved and no longer listed:

- I3: US2 AS2 now says "a machine-readable reporter (TAP)" (spec.md:L118), matching plan D10, R9 and the contract.
- U2: data-model.md now defines "Diff check" (L21-31) and `diff_check` in `equivalence.json` (L53, L66) and
  `leg.json` (L96). T019 and T029 cite them.
- F3: T029's allowed change set now includes the feature's own records under `specs/028-hygiene-leg-cpu/`
  (tasks.md:L213-215, data-model.md:L96).

The contract leg (`--gate contract`) now runs at the default `--jobs 1` in plan D4 (L161-162), quickstart step 7 (L31)
and T018 (L153-154). That resolves the blocking architecture finding ARCH-001 and is consistent across all three
artifacts. One new LOW finding (F4) comes from the new `diff_check` definition.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | LOW | spec.md:L147-148 (US3 AS1), L258-259 (FR-016); plan.md:L280-287 (D11); quickstart.md:L53-56; tasks.md:L218-225 (T030) | T030 defines "final head" as the last phase 2 commit that changes anything but `evidence/leg.json`. Spec FR-016, plan D11 and quickstart still say "the mission's final head" or "with no new commit" without that definition. Read literally, the final head is the later commit that records the evidence. This is unchanged since the previous run. | Carry T030's definition into FR-016 (or plan D11) and quickstart "Mission (CI)". |
| A1 | Ambiguity | LOW | spec.md:L282-283 (SC-002), L232-233 (FR-011), L123-124 (US2 AS4) | SC-002 says the operator sets the target "from the phase 2 re-measurement (FR-011)". FR-011 is the measurement at the phase 1 head, before any test moves. Elsewhere "re-measurement" (FR-015) means the measurement after the change. Tasks read it as FR-011 (T022). This is unchanged. | Reword SC-002 to "from the FR-011 measurement at the phase 1 head". |
| A2 | Ambiguity | LOW | spec.md:L272-273 (Key Entities, Leg measurement); data-model.md:L92 (`leg.json.local[]` label) | The spec's leg measurement includes one "at the baseline", and data-model.md offers the label `phase-1-base`, but no task records a local leg at the baseline. The baseline is covered only by the operator's CI figures (`pr178_ci`, T011). This is unchanged. | Drop `phase-1-base`, or add the local baseline leg to a task. |
| F2 | Inconsistency | LOW | tasks.md:L113-116 (T012), L120-123 (T013) | T012 says to commit the expected file "together with T011 and T013 and nothing else". T013 also edits `scripts/hygiene/index.js`, which a literal reading of "nothing else" excludes. This is unchanged. | Say "T011, T013 and its `index.js` import". |
| F4 | Inconsistency | LOW | data-model.md:L21-31 (Diff check), L53 (`equivalence.json.diff_check`), L66 (validation); tasks.md:L155-159 (T019) | The shared Diff check shape has exactly `base`, `head`, `checks[]` and `ok`. `equivalence.json.diff_check` adds "`checks[]` covers … plus `expected_file_commits`", and the validation reads `diff_check.expected_file_commits == 1`. That makes it a top-level field the shared shape does not list. It is unclear whether it is a `checks[]` entry or a sibling of `ok`. If it is only a sibling, `ok` can be `true` while the one-commit rule fails. | Either list `expected_file_commits` as an extra top-level field of `equivalence.json.diff_check` and require `ok` to include it, or make it a `checks[]` item (`item: "expected-file-commits"`) and validate `result: pass`. |
| D1 | Duplication | LOW | tasks.md:L166-168 (T021), L206-208 (T028); data-model.md:L92-94 | T021 measures the phase 1 head's `test:scripts` (5 runs) and pooled leg (7 runs). T028 measures the same head again, alternating with phase 2. Both write `leg.json` `test_scripts[]` and `local[]` entries labelled `phase-1-head`, and nothing says which runs feed `sc007`. This is unchanged. | State that `sc007` uses only T028's alternating runs and that T021 records context, or drop the overlap. |

### Coverage Summary Table

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T019, T024, T025, T029 | Diff checks for phase 1 and phase 2, both now defined in data-model.md |
| FR-002 | Yes | T010, T019, T025, T029 | |
| FR-003 | Yes | T001-T005 | Phase 2 uses the `no-behaviour` exemption (T023) |
| FR-004 | Yes | T007, T013 | T007 owns the rule extraction |
| FR-005 | Yes | T013, T014, T015, T016 | |
| FR-006 | Yes | T008, T016 | |
| FR-007 | Yes | T002, T008, T016 | |
| FR-008 | Yes | T010, T013, T016 | Fixture part in `test:scripts`; full compare outside `ciCommand` |
| FR-009 | Yes | T017 | |
| FR-010 | Yes | T018 | Contract leg at `--jobs 1`, as CI runs it |
| FR-011 | Yes | T020, T022 | |
| FR-012 | Yes | T003, T009, T020, T026 | |
| FR-013 | Yes | T004, T010, T013, T025 | |
| FR-014 | Yes | T024, T029 | |
| FR-015 | Yes | T021, T027, T028, T029 | T018, T021 and T028 run on one machine |
| FR-016 | Yes | T030 | Final head defined only in T030 (I1) |
| SC-001 | Yes | T017 | |
| SC-002 | Yes | T022, T027 | Operator sets the target at the gate between phases |
| SC-003 | Yes | T030 | |
| SC-004 | Yes | T016 | |
| SC-005 | Yes | T026 | |
| SC-006 | Yes | T019, T029 | `diff_check` defined; `expected_file_commits` placement unclear (F4) |
| SC-007 | Yes | T021, T028 | Which runs feed `sc007` is unclear (D1) |

### Constrained-Field Coverage

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Machine.cpus`, `.model`, `.node`, `.timer`, `.where` | data-model.md:L11-19 | T017, T018, T021, T022, T027, T028, T030 | Cited in the tasks preamble (tasks.md:L24-26); consistent |
| Diff check `base`, `head`, `checks[]`, `ok` | data-model.md:L21-31 | T019, T029 | Cited ("Diff check"); consistent |
| `baseline.json.revision`, `.scanner`, `.pr178_ci` | data-model.md:L33-39 | T011 | Cited; consistent |
| `equivalence.json.scanners` (`control.emitter`, `*.blobs`) | data-model.md:L47 | T002, T008 | Cited; consistent |
| `equivalence.json.env` | data-model.md:L48 | T008 | Cited; "no OS username" consistent |
| `equivalence.json.cases[]` (`expected_exit`) | data-model.md:L49, L55-56 | T008 | Cited; consistent |
| `equivalence.json.scanner_refused` | data-model.md:L50, L61-62 | T008 | Cited; consistent |
| `equivalence.json.differences` | data-model.md:L51 | T008, T016 | Cited; `0` consistent |
| `equivalence.json.control` | data-model.md:L52 | T008, T016 | Cited; exit 1 consistent |
| `equivalence.json.diff_check` (`expected_file_commits == 1`) | data-model.md:L53, L66 | T019 | Cited; item list matches T019; placement of `expected_file_commits` unclear (F4) |
| `equivalence-expected.json.baseline` | data-model.md:L72 | T012, T013 | Cited; equality with `baseline.json` consistent |
| `equivalence-expected.json.in_process[]` | data-model.md:L73 | T012, T013 | Cited; `{}` default options consistent |
| `equivalence-expected.json.cli[]` | data-model.md:L74 | T012, T013 | Cited; relative argv consistent |
| `cpu.json.scan` (`reduction ≥ 0.40`, every run exit 0, zero count) | data-model.md:L85 | T017 | Cited; 7 runs each consistent |
| `cpu.json.new_tests_cost` (≥ 5 runs, `median_cpu_s ≤ 5`) | data-model.md:L86 | T017 | Cited; consistent |
| `leg.json.local[]` (`label`, `gate` enums, ≥ 7 runs per SC-007 head) | data-model.md:L92 | T018, T021, T028, T029, T030 | Cited; `phase-1-base` never produced (A2) |
| `leg.json.test_scripts[]` (≥ 5 runs per SC-007 head) | data-model.md:L93 | T021, T028 | Cited; 5 runs consistent |
| `leg.json.sc007` (`verdict` enum) | data-model.md:L94 | T028 | Cited; consistent |
| `leg.json.ci[]` | data-model.md:L95 | T030 | Cited; same run, different attempts, both completed: consistent |
| `leg.json.diff_check` | data-model.md:L96 | T029 | Cited; allowed change set and forbidden paths match T029 |
| `leg.json.sc003` (`floor_s`, `floor_inputs`) | data-model.md:L97 | T030 | Cited; local CPU term at `final-head` with `--jobs 4` consistent |
| `phase-2-*.json.files[]` (`kind` enum), `.slowest` | data-model.md:L104-105 | T022, T027 | Cited; consistent |
| `phase-2-*.json.target_s` (only in `after`) | data-model.md:L106 | T022, T027 | Cited; consistent |
| `test-inventory-*.txt` (byte order, duplicates kept, `count:` = `# tests`) | data-model.md:L108-113 | T003, T020, T026 | Cited; consistent |

No constraint stated in a task contradicts data-model.md.

### Constitution Alignment Issues

None.

- VII: fixtures are built at run time, evidence is redacted (T016, data-model.md), and the OS username is never
  recorded (T002, T013). Diff check commands use relative paths only (data-model.md:L27).
- VIII: phase 1 has a tests-only red commit (T005). Phase 2 records `tdd-exempt.md` kind `no-behaviour` (T023) for the
  reviewer to judge.
- IX: the operator sets the targets, and the SC-002 operator gate sits between the phases.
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

- There are no CRITICAL, HIGH or MEDIUM findings. Tasks may go to `/speckit-implement` once the operator approves them.
- LOW (optional improvements):
  - F4: say where `expected_file_commits` sits in `equivalence.json.diff_check` and tie it to `ok` (data-model.md edit).
  - I1: carry T030's final-head definition into FR-016, D11 and quickstart.
  - A1: reword SC-002.
  - A2: drop or produce the `phase-1-base` label.
  - F2: widen T012's commit scope wording.
  - D1: state which runs feed `sc007`.
- After any edit to spec, plan, data-model or tasks, re-run `/speckit-squad-analyze` so the report's `input_digest`
  stays current.
