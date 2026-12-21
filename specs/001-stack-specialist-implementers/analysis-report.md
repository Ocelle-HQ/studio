---
analyzed_at: 2026-12-21T21:28:04Z
input_digest: sha256:c5e3d9b18d447ea690fa5dc8c03d9d0fc9ba15ab5401a6c7b8c5824d51a6ead4
critical: 0
high: 1
medium: 1
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/001-stack-specialist-implementers` (tasks.md as committed at 92ffcaa, 69 tasks; plan.md as committed
at d6892a2). Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md, contracts/, quickstart.md,
`.specify/memory/constitution.md`. The red-first mechanics the tasks rely on were checked against
`tooling/speckit/bin/story-test.sh`, the story extension's `tdd-check.sh` and `story-config.yml` (`test_pathspec`).
No `before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

Known context, not reported as findings: only `rust-randy` lands in this mission (F-2a); phase 9 is an operator
round whose principle VI wording is drafted and approved at that round (operator decision A1, option a); no
scorecard files are created on the feature branch (operator decision I1, option a); the operator id in `specs/`
records is the known hygiene dependency on triage 011; plan edits after the plan-gate row are handled by the
orchestrator.

Resolved since the previous report (4acd85d): the previous G1 (T014 names `phase`, `profile`, `rule`, sorted
`paths` and `profile_section`), G2 (T049 names the six columns and the HEAD rule), I1 (the `test:scripts` tasks
T002, T012, T030, T046 and T061 are now the first implementation task of each phase, so a red commit holds test
files only), G4 (T057 adds the landing record to `/ocelle-run`), I2 (plan phase 9, F-1 and the new A1 fork
decision), I3 (plan phase 7 prerequisites 2, 5, 6; `triage-status.test.mjs` and the `docs/development-workflow.md`
edits of phases 7 and 8 in the plan), and I4 (phase 2 header points at its checkpoint). The previous G3 and U1 are
only partly resolved; what remains is reported below as G1 and I1. Findings are numbered afresh.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| G1 | Coverage | HIGH | data-model.md:L91-96; tasks.md:L189 (T054), L177 (T045) | T054 now names the "Phase measurement" fields `profile`, `window`, `rounds`, `commits`, `signals.*` and `revert_scope`, but not `red_first_failed` (bool; true when any committed `round-k.md` of the phase has `tdd_check: fail` or `unavailable`, data-model L95-96) or `findings[]` (whose `lens` is `"unattributed"` for rounds without the column). T045 says "every field" and then lists the same six, so neither the implementing task nor the test names these two constrained fields. T054 reads `tdd_check`, but that is a "Review round addition" citation, not one for `PhaseMeasurement.red_first_failed`. | Add `red_first_failed` (with its `fail`/`unavailable` rule) and `findings` (`lens` or `unattributed`) to the "Phase measurement" field list in T054 and in T045. |
| I1 | Inconsistency | MEDIUM | tasks.md:L9-11, L46 (T001); tooling/speckit/bin/story-test.sh:L41; tdd-check.sh:L66-72, L98-99 | tasks.md now says that a test of a module the phase creates loads it "inside the test (dynamic `import()` or spawning the CLI), so its absence is a failing assertion, not an unusable suite (`ERR_MODULE_NOT_FOUND`)". T001 loads `lib/phase-paths.mjs` "with a dynamic `import()` inside each test". That does not hold for an unguarded dynamic import. Probe on node v22 with `node --test --test-reporter=tap`: a test that does `await import('./lib/phase-paths.mjs')` on a missing file exits 1, but its TAP output contains `code: 'ERR_MODULE_NOT_FOUND'`. `story-test.sh` L41 greps the whole output for that string and classifies the file as unusable (exit 2). `red.sh` then records no red commit, and `tdd-check.sh` check 2 (final tests run against base, where the module is absent) reports "unusable red evidence". The same probe with `await import(...).catch(() => null)` followed by `assert.ok(m)` prints no such string and is classed as an assertion failure (exit 1). Spawning a missing CLI is fine: node reports `MODULE_NOT_FOUND`, which the grep does not match. | In the tasks.md header and T001, require the dynamic import to be guarded so the load error is not printed (for example `const m = await import(url).catch(() => null); assert.ok(m, '...')`), or use the spawn form. |
| A1 | Ambiguity | LOW | plan.md:L57 | The performance goals (routing under 1 s; scorecard generation under 10 s "on the repository's records") have no spec requirement and no task. The scorecard half also conflicts with the fixtures-only rule of phases 7 and 8. | Drop them, mark them informational, or restate the scorecard goal on a fixture. |
| A2 | Ambiguity | LOW | research.md:L200-201; plan.md:L148, L172, L296-297; tasks.md:L175 (T043), L184 (T049); data-model.md:L83-85 | The set of paths `record-gate.sh --approvals` accepts is stated two ways. research R9, the plan tree and T049 give the pattern `docs/governance/<name>-approvals.md` (`^docs/governance/[a-z0-9]+(-[a-z0-9]+)*-approvals\.md$`). T043 and plan phase 7 say "other paths" or "any other path" are refused, and data-model says the gate record is written only through `docs/governance/scorecard-approvals.md`. The test task does not say whether, for example, `docs/governance/other-approvals.md` is accepted or refused. | In T043 (and plan phase 7), state the accepted pattern and add one case each: a matching non-scorecard name, and a non-matching name. |
| I2 | Inconsistency | LOW | quickstart.md:L30; contracts/route-cli.md:L16-19 | The quickstart § 2 example output omits `profile_section`, which the contract's stdout line always contains (`sha256:<hex>` or `null`). | Add `"profile_section":...` to the example. |
| D1 | Duplication | LOW | spec.md:L705-712 (FR-024), L651-668 (FR-030), L340-345 (US7 s12), L778 (SC-006) | The rule that no gate runs or reads the scorecard is stated in full in FR-024, FR-030, US7 s12 and SC-006. The texts agree, so this is only redundancy. | Keep FR-024 as the canonical statement and have the others refer to it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 routing-only-by-script | Yes | T006, T014, T015, T018, T037 | engine `route` step T010/T018 |
| FR-002 path-patterns | Yes | T003, T024, T026 | `lit-lilly`/`svelte-sven` entries deferred (F-2a) |
| FR-003 phase-path-extraction | Yes | T001, T004, T005 | see I1 on how T001 loads the module |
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

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| RoutingConfiguration.default / .implementers / .specialists | data-model.md:L8-12 | T003, T026 | cited; values consistent |
| RootFiles.root_files | data-model.md:L17-20 | T004, T005 | cited with the five required names |
| RoutingRecord.paths / .phase / .profile / .profile_section / .rule | data-model.md:L24-27 | T014 | cited (sorted `paths` stated) |
| LandingStart start.sha | data-model.md:L32-35 | T047, T048 | cited in T047 |
| LandingRecord.feature / .pr / .phases / .landing / .followed_up / .squash / .head | data-model.md:L37-49 | T047 | cited |
| TriageRecord.followed_up | data-model.md:L51-53 | T051 | cited with the `<feature-dir>/phase-<N>` format; tested by T042 |
| ReviewRound.Category / .Lens | data-model.md:L57-59 | T052 | cited |
| ReviewRound.tdd_check | data-model.md:L59-60 | T054 | cited |
| classes.json lenses.lit / lenses.svelte / area_paths / stack_lenses / required_areas | data-model.md:L64-70 | T031 | cited |
| classes.json finding_categories / scorecard | data-model.md:L71-72 | T053 | cited; `min_sample: 5` consistent |
| RemoteSignalSnapshot.sources | data-model.md:L74-79 | T054 | cited; no task writes the file on this branch (I1 decision) |
| ScorecardGateRecord columns and HEAD | data-model.md:L81-87 | T049 | cited; "the `HEAD` of the commit before the row" equals the branch's `<base>`, because the row is the branch's first commit (consistent paraphrase); accepted path set, see A2 |
| PhaseMeasurement.profile / .window / .rounds / .commits / .signals.* / .revert_scope | data-model.md:L91-93 | T054 | cited |
| PhaseMeasurement.red_first_failed / .findings | data-model.md:L91-96 | none | not named in T054 or T045 (G1) |

tasks.md:L18 ("tasks cite `data-model.md` entities by name; the constrained fields listed there are part of each
task") is a blanket statement. Under this command it does not count as a field citation for any task.

**Constitution Alignment Issues:** none at CRITICAL.

- VIII (test-first): no conflict with the principle. Every behavioural phase (1-5, 7, 8) has red test tasks before
  its implementation, and the red commits now hold test files only. Phases 6 and 9 change only `.md` files and
  record `docs-only` exemptions. I1 is a mechanical problem that would stop phase 1's red proof; it does not
  conflict with the principle.
- I to VII, IX, X: no conflict found.

**Unmapped Tasks:** none. The `test:scripts` tasks (T002, T012, T030, T046, T061) and the re-rendering tasks (T019,
T035, T058, T064) support their phase's stories.

**Metrics:**

- Total Requirements: 38 (FR-001..FR-032, SC-001..SC-006; SC-007 excluded as a post-merge observation)
- Total Tasks: 69 (9 phases)
- Coverage % (requirements with >=1 task): 100% (38/38)
- Ambiguity Count: 2 (A1, A2)
- Duplication Count: 1 (D1)
- Critical Issues Count: 0
- Findings by severity: critical 0, high 1, medium 1, low 4 (total 6)

### Next Actions

- There is no CRITICAL finding. G1 is the one HIGH finding, a citation gap: edit tasks.md manually to add
  `red_first_failed` and `findings` to the "Phase measurement" field lists in T054 and T045.
- Before `/speckit-implement` (`/ocelle-run` phase 1), fix I1 in tasks.md (header and T001): guard the dynamic import
  so that a missing module is an assertion failure. As written, phase 1's red commit and `tdd-check.sh` would be
  classed as unusable.
- LOW findings (A1, A2, I2, D1) can go into the same edit or be left as they are. A1 and A2 touch plan.md, so the
  orchestrator's handling of post-gate plan edits applies.
- After the edits, run `/speckit-squad-analyze` again. The digest binds this report to the current inputs.
