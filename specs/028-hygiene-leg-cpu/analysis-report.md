---
analyzed_at: 2026-12-29T01:03:59Z
input_digest: sha256:7ddf2a4225deda09642b4fdf2308ab3220d1afa0e795e79799b8fe997f77f0d4
critical: 0
high: 3
medium: 6
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/028-hygiene-leg-cpu`. Artifacts: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md, contracts/equivalence-cli.md, contracts/test-inventory-cli.md. Constitution 1.1.0. No
`before_analyze` or `after_analyze` hooks are registered (`.specify/extensions.yml` has only `after_specify`).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage (constrained field) | HIGH | tasks.md:L159-161 (T021), L199-202 (T028), L207-211 (T030); data-model.md:L79-83 | The `leg.json` constrained fields `test_scripts[]` (at least 5 runs per SC-007 head), `sc007.verdict` (enum `pass`/`fail`/`inconclusive` with the 1.05 rule), `ci[]` (same `run_id` and `sha`, different attempts, both `completed`) and `sc003.floor_s` (`max(longest_ci_run_s, local_leg_cpu_s / 4)`) are named by T021, T028 and T030, but those tasks cite plan D11 and never data-model.md. No implementing task cites them as data-model.md `leg.json` fields. The values the tasks restate match data-model.md. T028 leaves out the `fail` verdict, which is only a paraphrase and not a contradiction. | Add "per data-model.md `leg.json` `test_scripts[]`" to T021, "`sc007` (data-model.md)" to T028, and "`ci[]` and `sc003` per data-model.md" to T030. |
| C2 | Coverage (constrained field) | HIGH | data-model.md:L11-19; tasks.md:L138-141 (T017), L156-164 (T020-T022), L196-202 (T027-T028) | `Machine.where` (enum `local`/`ci`) and `Machine.timer` (`/usr/bin/time` or `bash time`) are embedded in every measurement, but no task cites them. T017 and T022 only cite the containing record ("`cpu.json` (machine, …)"), and a bare entity reference does not count as a citation. | Name `Machine.where` and `Machine.timer` (data-model.md "Machine") in T017, and refer back to them in T021, T022, T027 and T028. |
| C3 | Coverage (constrained field) | HIGH | tasks.md:L88-94 (T008), L107-117 (T012-T013); data-model.md:L35-40, L57-65 | T008 cites data-model.md `equivalence.json` only as a whole. `equivalence.json.cases[]` (tree identifiers `clean`/`plant:<index>:<expectFailPattern>`/`fixture:<name>`, `expected_exit` rule, `count_line` for tree cases only), `equivalence.json.scanner_refused` (must equal the plants the scanner refuses, 27 at the baseline) and `equivalence.json.env` (values withheld, `username_forbidden` boolean only) have no explicit citation. The expected file's `baseline`, `in_process[]` (`{}` default options among them) and `cli[]` (argv relative to the fixture root) are asserted by T013 and written by T012, but both tasks cite only plan D4 and D6. | Add explicit data-model.md field citations to T008 (`cases[]`, `scanner_refused`, `env`) and to T012 and T013 (`equivalence-expected.json` `baseline`, `in_process[]`, `cli[]`). |
| I1 | Inconsistency | MEDIUM | spec.md:L258-259 (FR-016), L147-148 (US3 AS1); plan.md:L279-286 (D11); data-model.md:L79, L82-83; tasks.md:L207-211 (T030) | FR-016, D11 and data-model.md place both CI runs and the floor's local CPU term "at the final head with no new commit". T030 measures "at the phase 2 code head" and then commits `evidence/leg.json`, so the mission's final head is a later, evidence-only commit. The floor's local `--jobs 4` CPU term needs a `local[]` entry at the final head (data-model.md label `final-head`), but no task records one. T029 records `phase-2-head`. | State in spec/plan/tasks that "final head" means the last code head, with the evidence commit after it excluded. Name the `local[]` entry (label `phase-2-head` or `final-head`) that supplies the floor's CPU term, and add it to T029 or T030. |
| I2 | Inconsistency | MEDIUM | spec.md:L251-253 (FR-015); tasks.md:L199 (T028), L142-147 (T018), L159-161 (T021) | FR-015 requires the phase 1 and phase 2 SC-007 figures on "the same machine as the phase 1 measurement (FR-010)", which is T018's local leg. T028 instead binds to "the machine of T021", and no task requires T018 and T021 to share a machine. | Require T018, T021 and T028 to run on one machine, or change FR-015 to reference the FR-011 measurement. |
| I3 | Inconsistency | MEDIUM | spec.md:L118-120 (US2 AS2); plan.md:L259 (D10); contracts/test-inventory-cli.md:L87; research.md:L243-247 (R9) | US2 AS2 says `pnpm test:scripts` runs "with the spec reporter" to produce the name list. The plan, the contract and R9 deliberately use `--test-reporter=tap` and classify by the YAML `type: 'test'` field. | Change US2 AS2 to "a machine-readable reporter (TAP)", or say that the reporter is a plan choice. |
| I4 | Inconsistency | MEDIUM | tasks.md:L40-41 (phase 1 independent test), L148 (T019); quickstart.md:L29-35 | T019 cites "quickstart.md Phase 1 step 6" for the diff check. Step 6 is the new tests' cost. The diff review is step 8. The phase 1 independent test ("steps 1 to 6") leaves out step 7 (gates, contract leg) and step 8 (diff review), although T018 and T019 require both. | Change T019 to "step 8" and the independent test to "steps 1 to 8". |
| U1 | Underspecification | MEDIUM | plan.md:L189-194 (D6), L148-150 (D4); contracts/equivalence-cli.md:L71-73; tasks.md:L83-94 (T007, T008), L115-116 (T013), L220-221 | The D6 rule extractor is shared by `--control` (T008) and the coverage assertion (T013), and it must fail on unknown emitting forms. No task owns it, and no file is named for it. The dependency note ("T008 after T006 and T007 (it uses the rule extraction …)") implies it lives in T007's fixture builder, but T007's text does not include it. | Assign the extractor to one task and file (for example T007 in `equivalence-fixtures.mjs`, or a named module), and have T008 and T013 import it from there. |
| E1 | Coverage | MEDIUM | spec.md:L191-195 (FR-001), L291-295 (SC-006); tasks.md:L148-152 (T019), L179-211 (phase 2) | SC-006 and FR-001 apply to the whole mission's diff. T019 checks the diff only at the phase 1 head. No phase 2 task checks that phase 2 left `ci.yml`, plants, the hygiene `ciCommand`, the lockfile, exceptions and existing test assertions unchanged. FR-012 says assertions are "confirmed by reviewing the diff (SC-006)". | Add a phase 2 diff-check task (baseline..phase 2 head, the same items as T019 plus assertion review of moved tests) recorded as evidence. |
| A1 | Ambiguity | LOW | spec.md:L282-283 (SC-002), L232-233 (FR-011), L123-124 (US2 AS4) | SC-002 says the operator sets the target "from the phase 2 re-measurement (FR-011)". FR-011 is the measurement at the phase 1 head before any test moves, while "re-measurement" elsewhere (FR-015) means the measurement after the change. The plan and tasks read it as FR-011 (T022), which is consistent with "before phase 2's implementation starts". | Reword SC-002 to "from the FR-011 measurement at the phase 1 head". |
| A2 | Ambiguity | LOW | spec.md:L272-273 (Key Entities, Leg measurement); data-model.md:L79 | The spec's leg measurement includes one "at the baseline", and data-model.md offers the label `phase-1-base`, but no task records a local leg at the baseline. The baseline is otherwise covered only by the operator's CI figures (`pr178_ci`, T011). | Either drop `phase-1-base` or add the local baseline leg to a task. |
| F1 | Inconsistency | LOW | tasks.md:L156-164 (T020-T022) | T020 to T022 carry `[US1]` but implement US2 AS1, FR-011 and FR-012 (phase 2's baseline at the phase 1 head). | Relabel them `[US2]`, keeping their place in phase 1. |
| F2 | Inconsistency | LOW | tasks.md:L107-109 (T012), L116 (T013) | T012 says to commit the expected file "together with T011 and T013 and nothing else", but T013 also edits `scripts/hygiene/index.js`. | Say "T011, T013 and its `index.js` import". |
| D1 | Duplication | LOW | tasks.md:L159-161 (T021), L199-202 (T028) | T021 measures the phase 1 head's `test:scripts` (5 runs) and pooled leg (7 runs). T028 measures the same head again, alternating with phase 2. It is unclear whether T021's runs feed `sc007`. | State that `sc007` uses only T028's alternating runs and that T021 records context, or drop the overlap. |

### Coverage Summary Table

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T019, T024, T025 | Phase 2 diff check missing (E1) |
| FR-002 | Yes | T010, T019, T025 | |
| FR-003 | Yes | T001-T005 | Phase 2 `no-behaviour` exemption T023 |
| FR-004 | Yes | T007, T013 | Extractor owner unclear (U1) |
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
| FR-015 | Yes | T027, T028, T029 | Machine binding (I2) |
| FR-016 | Yes | T030 | Final-head meaning (I1) |
| SC-001 | Yes | T017 | |
| SC-002 | Yes | T022, T027 | Target set at operator gate between phases |
| SC-003 | Yes | T030 | |
| SC-004 | Yes | T016 | |
| SC-005 | Yes | T026 | |
| SC-006 | Yes | T019 | Phase 1 only (E1) |
| SC-007 | Yes | T021, T028 | |

### Constrained-Field Coverage

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Machine.where` | data-model.md:L19 | none | Uncited (C2) |
| `Machine.timer` | data-model.md:L18 | none (T017 implies) | Uncited (C2); D11 records the timer used |
| `baseline.json.revision`, `.scanner`, `.pr178_ci` | data-model.md:L25-27 | T011 | Cited; consistent |
| `equivalence.json.scanners` (`control.emitter`, `*.blobs`) | data-model.md:L35 | T002, T008 | Cited; consistent |
| `equivalence.json.env` | data-model.md:L36 | T008 (generic) | Not explicitly cited (C3) |
| `equivalence.json.cases[]` | data-model.md:L37, L42-43 | T008 (generic) | Not explicitly cited (C3); "outputs by digest" consistent |
| `equivalence.json.scanner_refused` | data-model.md:L38, L48-49 | none | Uncited (C3) |
| `equivalence.json.differences` | data-model.md:L39 | T016 | Cited; `0` consistent |
| `equivalence.json.control` | data-model.md:L40 | T016 | Cited; exit 1 consistent |
| `equivalence-expected.json.baseline` | data-model.md:L59 | T012, T013 | Plan-only citation (C3); equality with `baseline.json` consistent |
| `equivalence-expected.json.in_process[]` | data-model.md:L60 | T012, T013 | Plan-only citation (C3); `{}` default options consistent |
| `equivalence-expected.json.cli[]` | data-model.md:L61 | T012, T013 | Plan-only citation (C3); relative argv consistent |
| `cpu.json.scan` (`reduction ≥ 0.40`, every run exit 0, zero count) | data-model.md:L72 | T017 | Cited; consistent |
| `cpu.json.new_tests_cost` (≥ 5 runs, `median_cpu_s ≤ 5`) | data-model.md:L73 | T017 | Cited via D6 cost bound; consistent |
| `leg.json.local[]` (`label`, `gate` enums, ≥ 7 runs per SC-007 head) | data-model.md:L79 | T018, T021, T028, T029 | Cited in T018; `final-head` and `phase-1-base` labels never produced (I1, A2) |
| `leg.json.test_scripts[]` (≥ 5 runs per SC-007 head) | data-model.md:L80 | T021, T028 | No data-model.md citation (C1); 5 runs consistent |
| `leg.json.sc007.verdict` | data-model.md:L81 | T028 | No data-model.md citation (C1); paraphrase omits `fail` |
| `leg.json.ci[]` | data-model.md:L82 | T030 | No data-model.md citation (C1); consistent with D11 |
| `leg.json.sc003.floor_s` | data-model.md:L83 | T030 | No data-model.md citation (C1); CPU-term source unnamed (I1) |
| `phase-2-*.json.files[]` (`kind` enum) | data-model.md:L90 | T022, T027 | Cited; consistent |
| `phase-2-*.json.target_s` (only in `after`) | data-model.md:L92 | T022, T027 | Cited; consistent |
| `test-inventory-*.txt` (byte order, duplicates, `count:` = `# tests`) | data-model.md:L96-99 | T003, T020, T026 | Cited; consistent |

No task-stated constraint contradicts data-model.md.

### Constitution Alignment Issues

None. VII: fixtures are built at run time, evidence is redacted, and the OS username is never recorded. VIII: phase 1
has a tests-only red commit (T005). Phase 2 records `tdd-exempt.md` kind `no-behaviour`, which `tdd-check.sh`
accepts (the reviewer judges it). The scanner refactor is proven by fixture equivalence and the full compare. IX: the
operator sets the targets, and the operator gate for SC-002 sits between the phases. X: commits are signed off and
use conventional subjects.

### Unmapped Tasks

None. T023 (tdd-exempt record) supports FR-003 and constitution VIII. T005 (red commit) supports FR-003.

### Metrics

- Total Requirements: 23 (16 FR, 7 SC)
- Total Tasks: 30
- Coverage % (requirements with >= 1 task): 100
- Ambiguity Count: 2
- Duplication Count: 1
- Critical Issues Count: 0

### Next Actions

- No CRITICAL issues. The three HIGH findings are about task citations only (C1 to C3): the constraints the tasks
  state agree with data-model.md, but the tasks do not cite the data-model.md fields explicitly. Fix them by editing
  tasks.md (T008, T012, T013, T017, T021, T028, T030) before `/speckit-implement`.
- MEDIUM: decide what "final head" means and where the floor's CPU term comes from (I1, spec/plan/tasks). Bind
  T018, T021 and T028 to one machine (I2). Align US2 AS2 with the TAP reporter (I3, `/speckit-specify` refinement).
  Fix the quickstart step references (I4). Assign the rule extractor to a task (U1). Add a phase 2 diff-check task
  (E1).
- LOW: the reworded SC-002 (A1), the `phase-1-base` label (A2), the story labels on T020-T022 (F1), T012's commit
  scope (F2) and the T021/T028 overlap (D1) are optional improvements.
- After editing tasks.md (and spec.md for I3/A1 if chosen), re-run `/speckit-squad-analyze` so the report's
  `input_digest` is current.
