---
analyzed_at: 2026-12-29T21:43:57Z
input_digest: sha256:1a0e67eea5b0ffcaf16a02bca602b50ca9b49e981e6bbde88e3dbc83384fe445
critical: 0
high: 0
medium: 0
low: 11
coverage: 100
---

## Specification Analysis Report

Feature: `specs/028-hygiene-leg-cpu`. Artifacts: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md, contracts/equivalence-cli.md, contracts/test-inventory-cli.md. Constitution 1.1.0. No
`before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml` (only `after_specify`).

This run follows 5f0f1af1 ("resolve analysis findings U3, I5, I6, U4"), which changed spec.md, plan.md,
data-model.md, tasks.md and contracts/equivalence-cli.md after the previous report (digest `sha256:62f4b392…`).
The four fixes were checked against the artifacts and the repository:

- **U3 resolved.** FR-014 (spec.md:L265-269), a new Edge Case (L190-192), plan D9 step 3 (plan.md:L267-269) and
  T024 (tasks.md:L200-202) now pin every test of `scripts/hygiene/crate-names.test.mjs`, and any test that relies on
  a path-scoped exemption (`EXCLUDED`, `ALLOW_LIST`, `RULE_EXCEPTIONS`), to its file. Checked: `ALLOW_LIST`
  (`rules.mjs` L24) and `RULE_EXCEPTIONS` (`rules.mjs` L183) exist under those names; `crate-names.mjs` `EXCLUDED`
  item 7 (`whole-file`) names `scripts/hygiene/crate-names.test.mjs`; item 4's anchors in `hygiene.test.mjs`
  (L204-205) and `rules.mjs` (L26) still match FR-014, D2, D9, T014, T015 and T024.
- **I5 resolved.** US1 says "about 30 times" (spec.md:L82-83), in line with Background (L44-46).
- **I6 resolved.** Plan Technical Context (plan.md:L32-34) and the contract (equivalence-cli.md:L13-16) now say
  `scripts/check-hygiene.mjs` loads `yaml` through dynamic `import('yaml')`. Checked: `check-hygiene.mjs` L142,
  `await import('yaml')`. The `node_modules` link is needed.
- **U4 resolved.** data-model `leg.json.ci[]` (L96), plan D11 (plan.md:L297-298) and T030 (tasks.md:L228-229)
  require `conclusion: "success"` for both CI runs. quickstart.md and research.md R7 were not updated (I7 below).

Three new LOW findings and one new wording finding are reported. The seven older LOW findings (U5, I1, A1, A2, F2,
F4, D1) are still open. Their line references are updated to the current files.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I7 | Inconsistency | LOW | quickstart.md:L51-56 ("Mission (CI)"); research.md:L218-221 (R7); vs data-model.md:L96, plan.md:L296-298, tasks.md:L228-231 | After the U4 fix, data-model, plan D11 and T030 require both CI runs to have conclusion `success`, and the orchestrator relays the conclusion. Quickstart still says only "both completed", and its list of relayed fields has no conclusion. Research R7 also still says "both runs must be completed". | Change quickstart "Mission (CI)" to "both completed with conclusion `success`" and add conclusion to the relayed fields. Update research R7 too, or mark it as superseded by D11. |
| U6 | Underspecification | LOW | spec.md:L190-192 (Edge Cases, "Tests exempt by path"); scripts/hygiene/crate-names.test.mjs:L258 | The new Edge Case says every test of `crate-names.test.mjs` "would be refused once moved". Checked: `crateNameFindings('tooling/speckit/test/moved.test.mjs', <that file>)` returns 1 finding (line 258), and the file holds about 28 tests. FR-014 pins the whole file anyway, which is a stricter rule and stays sound. Only the reason given in the Edge Case overstates the risk. | Reword it: tests of that file may hold text exempt only by its path (one does today, line 258), so phase 2 leaves the whole file in place. |
| F5 | Inconsistency | LOW | tasks.md:L85-91 (T007 `[P]`), L245-246 (Dependencies), L256 (Parallel example); plan.md:L180 (D6) | T007's fixture builder must match "each guarded regex of `LINE_GUARDS`" at least once, but T006 creates that table, and T007 is marked `[P]` and runs in parallel with T006. The `[P]` definition (tasks.md:L30) says "no dependency on an open task". The set of guarded regexes is fixed in D3 (counts per rule), so the work can be done, but the table's entry names come from T006. | Order T007 after T006, or have T007 take the regex list from plan D3 and leave the check against the table to T013. |
| A3 | Ambiguity | LOW | tasks.md:L138-139 (T015) | "the `rules.mjs` allow-list lines, including the two `crate-names.mjs` anchors on, stay intact" is garbled ("anchors on,"). T014 (L131-132) says the same thing clearly. | Reword as in T014: "including the two lines `crate-names.mjs` anchors its old-crate-name exemption on". |
| U5 | Underspecification | LOW | tasks.md:L118-124 (T013); plan.md:L138-146, L161-164 (D4); reviews/execution/architecture-2.json (ARCH-002, note) | `equivalence-fixtures.test.mjs` stays in `test:scripts` permanently. It asserts against this mission's `evidence/baseline.json` and against an expected file that "nothing later may rewrite". After the mission, any intended change to a rule, a finding text or a new rule id fails it. No task documents how to re-record it. This is the same as architecture note ARCH-002, which is still open. | Document the re-recording (`record --baseline <rev> --force`, with a new baseline record) in `docs/hygiene.md` within a phase 1 task, or bind the test to the expected file's own `baseline` block. |
| I1 | Inconsistency | LOW | spec.md:L158-159 (US3 AS1), L279-280 (FR-016); plan.md:L294-298 (D11); quickstart.md:L51-56; tasks.md:L227-236 (T030) | T030 defines "final head" as the last phase 2 commit that changes anything but `evidence/leg.json`. FR-016, plan D11 and quickstart say "the mission's final head" or "with no new commit" without that definition. Read literally, the final head is the later commit that records the evidence. Unchanged. | Carry T030's definition into FR-016 (or plan D11) and quickstart "Mission (CI)". |
| A1 | Ambiguity | LOW | spec.md:L303-304 (SC-002), L246-247 (FR-011), L134-135 (US2 AS4) | SC-002 says the operator sets the target "from the phase 2 re-measurement (FR-011)". FR-011 is the measurement at the phase 1 head, before any test moves. Elsewhere "re-measurement" (FR-015) means the measurement after the change. Tasks read it as FR-011 (T022). Unchanged. | Reword SC-002 to "from the FR-011 measurement at the phase 1 head". |
| A2 | Ambiguity | LOW | spec.md:L293-294 (Key Entities, Leg measurement); data-model.md:L93 (`leg.json.local[]` label) | The spec's leg measurement includes one "at the baseline", and data-model.md offers the label `phase-1-base`, but no task records a local leg at the baseline. The baseline exists only as CI figures (`main_ci`, `pr178_ci`, T011). Unchanged. | Drop `phase-1-base`, or add the local baseline leg to a task. |
| F2 | Inconsistency | LOW | tasks.md:L114-117 (T012), L118-124 (T013) | T012 says to commit the expected file "together with T011 and T013 and nothing else". T013 also edits `scripts/hygiene/index.js`, which a literal reading of "nothing else" excludes. Unchanged. | Say "T011, T013 and its `index.js` import". |
| F4 | Inconsistency | LOW | data-model.md:L21-31 (Diff check), L54 (`equivalence.json.diff_check`), L67 (validation); tasks.md:L159-163 (T019) | The shared Diff check shape has exactly `base`, `head`, `checks[]` and `ok`. `equivalence.json.diff_check` adds `expected_file_commits` "plus" the checks, and the validation reads `diff_check.expected_file_commits == 1`. It is unclear whether this is a `checks[]` item or a sibling of `ok`. If it is a sibling, `ok` can be `true` while the one-commit rule fails. Unchanged. | Make it a `checks[]` item (`item: "expected-file-commits"`), or list it as an extra top-level field and require `ok` to include it. |
| D1 | Duplication | LOW | tasks.md:L170-172 (T021), L214-216 (T028); data-model.md:L93-95 | T021 measures the phase 1 head's `test:scripts` (5 runs) and pooled leg (7 runs). T028 measures the same head again, alternating with phase 2. Both write `leg.json` `test_scripts[]` and `local[]` entries labelled `phase-1-head`, and nothing says which runs feed `sc007`. Unchanged. | State that `sc007` uses only T028's alternating runs and that T021 records context, or drop the overlap. |

### Coverage Summary Table

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T019, T024, T025, T029 | Diff checks for phase 1 and phase 2; tests under path-scoped exemptions stay put (T024) |
| FR-002 | Yes | T010, T019, T025, T029 | |
| FR-003 | Yes | T001-T005 | Phase 2 uses the `no-behaviour` exemption (T023) |
| FR-004 | Yes | T007, T013 | `old-crate-name` fixture via D6 extraction (T007); T007/T006 ordering (F5) |
| FR-005 | Yes | T013, T014, T015, T016 | |
| FR-006 | Yes | T008, T016 | Every plant (30 at the baseline) |
| FR-007 | Yes | T002, T008, T016 | |
| FR-008 | Yes | T010, T013, T016 | Fixture part in `test:scripts`; the full compare stays out of `ciCommand` |
| FR-009 | Yes | T017 | |
| FR-010 | Yes | T018 | Contract leg at `--jobs 1` |
| FR-011 | Yes | T020, T022 | |
| FR-012 | Yes | T003, T009, T020, T026 | |
| FR-013 | Yes | T004, T010, T013, T025 | |
| FR-014 | Yes | T024, T029 | Both `hygiene.test.mjs` anchors and `crate-names.test.mjs` pinned; Edge Case reason overstated (U6) |
| FR-015 | Yes | T021, T027, T028, T029 | T018, T021 and T028 on one machine |
| FR-016 | Yes | T030 | Final head defined only in T030 (I1) |
| SC-001 | Yes | T017 | |
| SC-002 | Yes | T022, T027 | Operator sets the target between phases |
| SC-003 | Yes | T011, T030 | Baseline `main_ci` at 31f51699; conclusion `success` required (quickstart lags, I7) |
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
| `cpu.json.new_tests_cost` (≥ 5 runs, `median_cpu_s ≤ 5`) | data-model.md:L87 | T017 | Cited through "per data-model.md `cpu.json`" with D6's bound; values consistent |
| `leg.json.local[]` (`label`, `gate` enums, ≥ 7 runs per SC-007 head) | data-model.md:L93 | T018, T021, T028, T029, T030 | Cited; `phase-1-base` never produced (A2) |
| `leg.json.test_scripts[]` (≥ 5 runs per SC-007 head) | data-model.md:L94 | T021, T028 | Cited; consistent |
| `leg.json.sc007` (`verdict` enum) | data-model.md:L95 | T028 | Cited; consistent |
| `leg.json.ci[]` (`conclusion: "success"`) | data-model.md:L96 | T030 | Cited; T030 and plan D11 match; quickstart and research R7 lag (I7) |
| `leg.json.diff_check` | data-model.md:L97 | T029 | Cited; allowed set and forbidden paths match T029 |
| `leg.json.sc003` (`improvement_vs_baseline_s` against `main_ci`, `floor_s`, `floor_inputs`) | data-model.md:L98 | T030 | Cited; baseline reference matches T030 |
| `phase-2-*.json.files[]` (`kind` enum), `.slowest` | data-model.md:L105-106 | T022, T027 | Cited; consistent |
| `phase-2-*.json.target_s` (only in `after`) | data-model.md:L107 | T022, T027 | Cited; consistent |
| `test-inventory-*.txt` (byte order, duplicates kept, `count:` = `# tests`) | data-model.md:L109-114 | T003, T020, T026 | Cited; consistent |

No constraint stated in a task contradicts data-model.md.

### Constitution Alignment Issues

None found in the artifacts.

- VII: fixtures are built at run time, including the `old-crate-name` value (plan D6). Evidence is redacted (D12,
  T016). The OS username is never recorded (T002, T013). Pinning path-exempt tests to their files (FR-014) keeps
  phase 2 from needing a wider exemption.
- VIII: phase 1 has a tests-only red commit (T005). Phase 2 records `tdd-exempt.md` kind `no-behaviour` (T023) for
  the reviewer to judge.
- IX: the targets belong to the operator. The newest spec, plan and tasks approvals in `approvals.md` were recorded
  at heads before ab5169d8 (the re-baseline) and 5f0f1af1 (the U3, I5, I6, U4 fixes). The amended artifacts still
  need the operator's re-approval, which also records decision (a) with the operator's id (VIII). This is a gate
  step, not a conflict in the artifacts.
- X: commits are signed off and use conventional subjects (tasks preamble).

### Unmapped Tasks

None. T005 (the red commit) and T023 (the `tdd-exempt.md` record) support FR-003 and constitution VIII.

### Metrics

- Total Requirements: 23 (16 FR, 7 SC)
- Total Tasks: 30
- Coverage % (requirements with >= 1 task): 100
- Ambiguity Count: 3
- Duplication Count: 1
- Critical Issues Count: 0

### Next Actions

- There are no CRITICAL, HIGH or MEDIUM findings. Before `/speckit-implement`, the operator re-approves the amended
  spec, plan and tasks (approvals predate ab5169d8 and 5f0f1af1).
- LOW findings (optional; none blocks implementation):
  - I7: in quickstart "Mission (CI)" and research R7, require conclusion `success` and list it among the relayed
    fields.
  - U6: change the reason in the "Tests exempt by path" Edge Case (one test of `crate-names.test.mjs` would be
    refused today, not every test).
  - F5: order T007 after T006, or drop `[P]` from T007.
  - A3: fix the T015 wording.
  - U5 (ARCH-002), I1, A1, A2, F2, F4, D1: as in the previous report.
- After any edit to spec, plan, data-model, research, quickstart, contracts or tasks, re-run
  `/speckit-squad-analyze` so the report's `input_digest` stays current.
