---
analyzed_at: 2026-12-21T22:08:48Z
input_digest: sha256:8ca0b39cdca27e8555098a06859ec1e09c4eddb3c70eb1e52cb7b8c39bf2fc89
critical: 0
high: 0
medium: 0
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/001-stack-specialist-implementers` (tasks.md as committed at aee31b9, 69 tasks; plan.md as committed
at d6892a2). Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md, contracts/, quickstart.md,
`.specify/memory/constitution.md`. The red-first mechanics the tasks rely on were checked against
`tooling/speckit/bin/story-test.sh` (L41 classification). No `before_analyze` or `after_analyze` hooks are
registered in `.specify/extensions.yml`.

Known context, not reported as findings: only `rust-randy` lands in this mission (F-2a); phase 9 is an operator
round whose principle VI wording is drafted and approved at that round (operator decision A1, option a); no
scorecard files are created on the feature branch (operator decision I1, option a); the operator id in `specs/`
records is the known hygiene dependency on triage 011; plan edits after the plan-gate row are handled by the
orchestrator.

Resolved since the previous report (b6ea408); only tasks.md changed (aee31b9):

- G1: T054 now prints `red_first_failed` and `findings[]`. T045 tests `red_first_failed` (set by a `tdd_check` of
  `fail` or `unavailable`) and `findings[]` (with `lens` or `unattributed`), as data-model L91-96 defines them.
- I1: the tasks.md header (L9-12) and T001 now require `await import(url).catch(() => null)` followed by an assert.
  Re-probed on node v22 with `node --test --test-reporter=tap` and a missing module: the test exits 1 and its output
  contains neither `SyntaxError` nor `ERR_MODULE_NOT_FOUND`. `story-test.sh` L41 therefore reports an assertion
  failure (exit 1), not an unusable file (exit 2).
- A2 (tasks side): T043 now accepts another `docs/governance/<name>-approvals.md` that matches research R9's pattern,
  and refuses a path that does not match it, a `..` path, or a feature's `approvals.md`. This agrees with research
  R9, the plan tree (L148, L172) and T049. The plan phase 7 prose has not changed and is reported below as I1.

Findings are numbered afresh.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| A1 | Ambiguity | LOW | plan.md:L57 | The performance goals (routing under 1 s; scorecard generation under 10 s "on the repository's records") have no spec requirement and no task. The scorecard half also conflicts with the fixtures-only rule of phases 7 and 8. | Drop them, mark them informational, or restate the scorecard goal on a fixture. |
| I1 | Inconsistency | LOW | plan.md:L295-297 (phase 7); tasks.md:L176 (T043); research.md:L200-201; plan.md:L148, L172 | Plan phase 7 still says that for `record-gate.test.mjs` "any other path" than `docs/governance/scorecard-approvals.md` is refused. T043, research R9 and the plan tree accept any path matching `^docs/governance/[a-z0-9]+(-[a-z0-9]+)*-approvals\.md$`. The tasks are now the precise statement; the plan prose is out of step with them. | Align plan phase 7 with T043 (accepted pattern; refusal of non-matching paths). This is a post-gate plan edit, so the orchestrator's handling applies. |
| I2 | Inconsistency | LOW | quickstart.md:L30; contracts/route-cli.md:L16-19 | The quickstart § 2 example output omits `profile_section`, which the contract's stdout line always contains (`sha256:<hex>` or `null`). | Add `"profile_section":...` to the example. |
| D1 | Duplication | LOW | spec.md:L705-712 (FR-024), L651-668 (FR-030), L340-345 (US7 s12), L778 (SC-006) | The rule that no gate runs or reads the scorecard is stated in full in FR-024, FR-030, US7 s12 and SC-006. The texts agree, so this is only redundancy. | Keep FR-024 as the canonical statement and have the others refer to it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 routing-only-by-script | Yes | T006, T014, T015, T018, T037 | engine `route` step T010/T018 |
| FR-002 path-patterns | Yes | T003, T024, T026 | `lit-lilly`/`svelte-sven` entries deferred (F-2a) |
| FR-003 phase-path-extraction | Yes | T001, T004, T005 | T001 loads the module through a guarded import |
| FR-004 three-rules | Yes | T006, T014 | |
| FR-005 json-output-exit-codes | Yes | T006, T008, T014 | |
| FR-006 refusals | Yes | T007, T014 | |
| FR-007 routing-test-first | Yes | T006-T009 | |
| FR-008 profile-structure | Yes | T020, T022, T023, T025 | |
| FR-009 contract-byte-check-plant | Yes | T020, T021, T023 | |
| FR-010 specialist-names-in-check-9 | Yes | T020, T023 | |
| FR-011 same-tools-procedures | Yes | T023, T025 | |
| FR-012 lit-svelte-lenses-areas | Yes | T027, T028, T031, T034 | |
| FR-013 phase-lenses | Yes | T027, T032, T033 | |
| FR-014 verdict-rejects-implementer | Yes | T029 | regression |
| FR-015 docs-and-skills | Yes | T033, T034, T036-T038, T055-T057, T063, T065 | `/ocelle-run` landing record now in T057 |
| FR-016 measurement-inputs | Yes | T045, T054 | |
| FR-017 category-lens-columns | Yes | T045, T052, T053, T054 | |
| FR-018 post-merge-signals | Yes | T045, T054 | |
| FR-019 deterministic-regenerate-check | Yes | T045, T054 | fixtures only (I1 decision) |
| FR-020 n-and-min-sample | Yes | T045, T053, T054 | |
| FR-021 attribution-only-routed | Yes | T045, T054 | |
| FR-022 amendment-candidates | Yes | T059, T062 | |
| FR-023 after-a-run-procedure | Yes | T063, T065 | prose, verified by review |
| FR-024 no-gate-reads-scorecard | Yes | T060, T061 | R12 scope |
| FR-025 scorecard-not-review-input | Yes | T052, T063 | prose, verified by review |
| FR-026 amendment-windows | Yes | T008, T013, T059, T062 | |
| FR-027 routing-record | Yes | T008, T009, T011, T014-T016, T037, T038 | |
| FR-028 followed-up-phase | Yes | T040, T042, T047, T051 | |
| FR-029 signal-values-unattributed | Yes | T045, T054 | |
| FR-030 committed-inputs-only | Yes | T045, T054, T057 | |
| FR-031 constitution-vi | Yes | T066-T069 | operator round (A1 decision) |
| FR-032 landing-record | Yes | T040, T041, T047, T048, T056 | |
| SC-001 routing-fixture-cases | Yes | T006, T007, T008 | |
| SC-002 contract-plant | Yes | T020, T021 | |
| SC-003 non-implementer-stops | Yes | T007 | |
| SC-004 scorecard-determinism | Yes | T045 | |
| SC-005 n-and-insufficient-data | Yes | T045 | |
| SC-006 no-gate-reads-metrics | Yes | T060 | |
| SC-007 first-rust-op-to-randy | n/a | n/a | post-merge observation, excluded from the denominator |

tasks.md:L19 ("tasks cite `data-model.md` entities by name; the constrained fields listed there are part of each
task") is a blanket statement. Under this command it does not count as a field citation for any task; every
constrained field above has an explicit citation in an implementing task regardless.

**Constitution Alignment Issues:** none.

- VIII (test-first): no conflict. Every behavioural phase (1-5, 7, 8) has red test tasks before its implementation.
  The red commits hold test files only, and tests of modules the phase creates load them through a guarded import or
  by spawning the CLI, so `red.sh` and `tdd-check.sh` can classify the red run as assertion failures. Phases 6 and 9
  change only `.md` files and record `docs-only` exemptions.
- I to VII, IX, X: no conflict found.

**Unmapped Tasks:** none. The `test:scripts` tasks (T002, T012, T030, T046, T061) and the re-rendering tasks (T019,
T035, T058, T064) support their phase's stories.

**Metrics:**

- Total Requirements: 38 (FR-001..FR-032, SC-001..SC-006; SC-007 excluded as a post-merge observation)
- Total Tasks: 69 (9 phases)
- Coverage % (requirements with >=1 task): 100% (38/38)
- Ambiguity Count: 1 (A1)
- Duplication Count: 1 (D1)
- Critical Issues Count: 0
- Findings by severity: critical 0, high 0, medium 0, low 4 (total 4)

### Next Actions

- There are no CRITICAL, HIGH or MEDIUM findings. The tasks may proceed to the tasks gate and `/speckit-implement`
  (`/ocelle-run` phase 1).
- LOW findings are optional improvements. I1 and A1 touch plan.md, so the orchestrator's handling of post-gate plan
  edits applies. I2 is a one-line quickstart edit. D1 can stay as it is.
- If any input changes, run `/speckit-squad-analyze` again. The digest binds this report to the current inputs.
