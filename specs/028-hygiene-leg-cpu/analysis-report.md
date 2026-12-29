---
analyzed_at: 2026-12-29T01:07:17Z
input_digest: sha256:64b05ba5f3c8812dd2bb636032375d11084ec1529838d157ee6124e03f9306dd
critical: 0
high: 0
medium: 2
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/028-hygiene-leg-cpu`. Artifacts: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md, contracts/equivalence-cli.md, contracts/test-inventory-cli.md. Constitution 1.1.0. No
`before_analyze` or `after_analyze` hooks are registered (`.specify/extensions.yml` has only `after_specify`).

This run follows tasks.md commit 7707e58f, which addressed the previous report (digest `sha256:7ddf2a42…`). These
findings are now resolved and no longer listed: C1, C2 and C3 (data-model.md field citations added to T008, T012,
T013, T021, T028 and T030, and the Machine fields cited in the tasks preamble), I2 (T018, T021 and T028 bound to one
machine), I4 (quickstart step references), U1 (T007 owns the rule extraction), E1 (T029 adds the phase 2 diff
check) and F1 (T020 to T022 relabelled `[US2]`). I1 is downgraded from MEDIUM to LOW, because T030 now defines the
final head and records `local[]` `final-head`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I3 | Inconsistency | MEDIUM | spec.md:L118-120 (US2 AS2); plan.md:L259 (D10); contracts/test-inventory-cli.md:L87; research.md:L243-247 (R9) | US2 AS2 says `pnpm test:scripts` runs "with the spec reporter" to produce the name list. The plan, the contract and R9 deliberately use `--test-reporter=tap` and classify by the YAML `type: 'test'` field. This is unchanged since the previous run. | Change US2 AS2 to "a machine-readable reporter (TAP)", or say that the reporter is a plan choice (`/speckit-specify` refinement). |
| U2 | Underspecification | MEDIUM | tasks.md:L154-158 (T019), L211-215 (T029); data-model.md:L29-53 (`equivalence.json`), L75-83 (`leg.json`) | T019 records its diff check in `evidence/equivalence.json` as `diff_check`, and T029 records its check in `evidence/leg.json` as `diff_check`. data-model.md defines no `diff_check` field in either record. It gives no shape (paths checked, base and head revisions, result) and no validation rule, so the field cannot be checked against data-model.md. T019's text was already present in the previous run but was not reported then. T029's is new. | Add `diff_check` to data-model.md for both records (for example `{base, head, paths, unchanged: bool, notes}` with validation `unchanged == true`), or have both tasks write a separate evidence file that data-model.md defines. |
| I1 | Inconsistency | LOW | spec.md:L147-148 (US3 AS1), L258-259 (FR-016); plan.md:L279-286 (D11); quickstart.md:L53-55; tasks.md:L216-223 (T030) | T030 now defines "final head" as the last phase 2 commit that changes anything but `evidence/leg.json`, and adds the `final-head` local CPU entry. Spec FR-016, plan D11 and quickstart still say "the mission's final head" / "with no new commit" without that definition. Read literally, the final head is the later evidence-only commit. | Carry T030's definition into FR-016 (or plan D11) and quickstart "Mission (CI)" so all artifacts agree. |
| A1 | Ambiguity | LOW | spec.md:L282-283 (SC-002), L232-233 (FR-011), L123-124 (US2 AS4) | SC-002 says the operator sets the target "from the phase 2 re-measurement (FR-011)". FR-011 is the measurement at the phase 1 head before any test moves, while "re-measurement" elsewhere (FR-015) means the measurement after the change. Tasks read it as FR-011 (T022), which is consistent with "before phase 2's implementation starts". | Reword SC-002 to "from the FR-011 measurement at the phase 1 head". |
| A2 | Ambiguity | LOW | spec.md:L272-273 (Key Entities, Leg measurement); data-model.md:L79 | The spec's leg measurement includes one "at the baseline", and data-model.md offers the label `phase-1-base`, but no task records a local leg at the baseline. The baseline is otherwise covered only by the operator's CI figures (`pr178_ci`, T011). | Either drop `phase-1-base` or add the local baseline leg to a task. |
| F2 | Inconsistency | LOW | tasks.md:L113-116 (T012), L122 (T013) | T012 says to commit the expected file "together with T011 and T013 and nothing else". T013 also edits `scripts/hygiene/index.js`, which a literal reading of "nothing else" excludes. | Say "T011, T013 and its `index.js` import". |
| F3 | Inconsistency | LOW | tasks.md:L211-215 (T029), L185-187 (T023), L172 (checkpoint) | T029's phase 2 diff check allows only "test files, the `test:scripts` list, directory `index.js` files and evidence" to change from the phase 1 head. The same range also holds `reviews/phase-2/tdd-exempt.md` (T023), the SC-002 decision in `approvals.md` and the phase 1 review files, all committed after the phase 1 head. Read literally, the check fails on the mission's own flow files. | List the allowed flow files (`specs/028-hygiene-leg-cpu/` reviews, approvals and evidence), or restrict the check to paths outside `specs/028-hygiene-leg-cpu/`. |
| D1 | Duplication | LOW | tasks.md:L165-167 (T021), L205-207 (T028) | T021 measures the phase 1 head's `test:scripts` (5 runs) and pooled leg (7 runs). T028 measures the same head again, alternating with phase 2. Both write `leg.json` `test_scripts[]` and `local[]` entries labelled for the phase 1 head, and nothing says which runs feed `sc007`. | State that `sc007` uses only T028's alternating runs and that T021 records context, or drop the overlap. |

### Coverage Summary Table

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T019, T024, T025, T029 | Phase 1 and phase 2 diff checks |
| FR-002 | Yes | T010, T019, T025, T029 | |
| FR-003 | Yes | T001-T005 | Phase 2 `no-behaviour` exemption T023 |
| FR-004 | Yes | T007, T013 | Rule extraction owned by T007 |
| FR-005 | Yes | T013, T014, T015, T016 | |
| FR-006 | Yes | T008, T016 | |
| FR-007 | Yes | T002, T008, T016 | |
| FR-008 | Yes | T010, T013, T016 | Fixture part in `test:scripts`; full compare outside `ciCommand` |
| FR-009 | Yes | T017 | |
| FR-010 | Yes | T018 | |
| FR-011 | Yes | T020, T022 | |
| FR-012 | Yes | T003, T009, T020, T026 | |
| FR-013 | Yes | T004, T010, T013, T025 | |
| FR-014 | Yes | T024, T029 | |
| FR-015 | Yes | T021, T027, T028, T029 | One machine for T018, T021 and T028 |
| FR-016 | Yes | T030 | Final head defined in T030 only (I1) |
| SC-001 | Yes | T017 | |
| SC-002 | Yes | T022, T027 | Target set at the operator gate between phases |
| SC-003 | Yes | T030 | |
| SC-004 | Yes | T016 | |
| SC-005 | Yes | T026 | |
| SC-006 | Yes | T019, T029 | `diff_check` shape undefined (U2) |
| SC-007 | Yes | T021, T028 | Run source for `sc007` unclear (D1) |

### Constrained-Field Coverage

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Machine.cpus`, `.model`, `.node`, `.timer`, `.where` | data-model.md:L11-19 | T017, T018, T021, T022, T027, T028, T030 | Cited in the tasks preamble (tasks.md:L24-26), which binds every measurement task; consistent |
| `baseline.json.revision`, `.scanner`, `.pr178_ci` | data-model.md:L25-27 | T011 | Cited; consistent |
| `equivalence.json.scanners` (`control.emitter`, `*.blobs`) | data-model.md:L35 | T002, T008 | Cited; consistent |
| `equivalence.json.env` | data-model.md:L36 | T008 | Cited; "no OS username" consistent |
| `equivalence.json.cases[]` (`expected_exit`) | data-model.md:L37, L42-43 | T008 | Cited; "outputs by digest" consistent |
| `equivalence.json.scanner_refused` | data-model.md:L38, L48-49 | T008 | Cited; consistent |
| `equivalence.json.differences` | data-model.md:L39 | T008, T016 | Cited; `0` consistent |
| `equivalence.json.control` | data-model.md:L40 | T008, T016 | Cited; exit 1 consistent |
| `equivalence.json.diff_check` | not defined | T019 | Unresolved field (U2) |
| `equivalence-expected.json.baseline` | data-model.md:L59 | T012, T013 | Cited; equality with `baseline.json` consistent |
| `equivalence-expected.json.in_process[]` | data-model.md:L60 | T012, T013 | Cited; `{}` default options consistent |
| `equivalence-expected.json.cli[]` | data-model.md:L61 | T012, T013 | Cited; relative argv consistent |
| `cpu.json.scan` (`reduction ≥ 0.40`, every run exit 0, zero count) | data-model.md:L72 | T017 | Cited; 7 runs each consistent |
| `cpu.json.new_tests_cost` (≥ 5 runs, `median_cpu_s ≤ 5`) | data-model.md:L73 | T017 | Cited; consistent |
| `leg.json.local[]` (`label`, `gate` enums, ≥ 7 runs per SC-007 head) | data-model.md:L79 | T018, T021, T028, T029, T030 | Cited; `final-head` now produced (T030); `phase-1-base` never produced (A2) |
| `leg.json.test_scripts[]` (≥ 5 runs per SC-007 head) | data-model.md:L80 | T021, T028 | Cited; 5 runs consistent |
| `leg.json.sc007` (`verdict` enum) | data-model.md:L81 | T028 | Cited; consistent |
| `leg.json.ci[]` | data-model.md:L82 | T030 | Cited; same run, differing attempts, completed: consistent |
| `leg.json.sc003` (`floor_s`, `floor_inputs`) | data-model.md:L83 | T030 | Cited; local `--jobs 4` CPU term at `final-head` consistent |
| `leg.json.diff_check` | not defined | T029 | Unresolved field (U2) |
| `phase-2-*.json.files[]` (`kind` enum), `.slowest` | data-model.md:L90-91 | T022, T027 | Cited; consistent |
| `phase-2-*.json.target_s` (only in `after`) | data-model.md:L92 | T022, T027 | Cited; consistent |
| `test-inventory-*.txt` (byte order, duplicates, `count:` = `# tests`) | data-model.md:L96-99 | T003, T020, T026 | Cited; consistent |

No task-stated constraint contradicts data-model.md.

### Constitution Alignment Issues

None.

- VII: fixtures are built at run time, evidence is redacted (T016, data-model.md), and the OS username is never recorded (T002, T013).
- VIII: phase 1 has a tests-only red commit (T005). Phase 2 records `tdd-exempt.md` kind `no-behaviour` (T023), and the reviewer judges it. The scanner refactor is proven by fixture equivalence and the full compare.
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

- There are no CRITICAL or HIGH findings. Tasks may proceed to `/speckit-implement` once the operator approves them.
- MEDIUM:
  - I3: align US2 AS2 with the TAP reporter (`/speckit-specify` refinement of spec.md).
  - U2: define `diff_check` in data-model.md for `equivalence.json` and `leg.json` (plan/data-model edit), or point T019 and T029 at a defined evidence file.
- LOW (optional improvements):
  - I1: carry T030's final-head definition into FR-016, D11 and quickstart.
  - A1: reword SC-002.
  - A2: drop or produce the `phase-1-base` label.
  - F2: widen T012's commit scope wording.
  - F3: allow the flow files in T029's diff check.
  - D1: state which runs feed `sc007`.
- After any edit to spec, plan, data-model or tasks, re-run `/speckit-squad-analyze` so the report's `input_digest` is current.
