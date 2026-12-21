---
analyzed_at: 2026-12-21T21:23:37Z
input_digest: sha256:cfbf7a78c085b35b36e1bfc96b2e7bea5a1e28bab528d230e2fef5ece5b47174
critical: 0
high: 3
medium: 4
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/001-stack-specialist-implementers` (tasks.md as committed at fc53a4e, 69 tasks; plan.md and
quickstart.md as committed at 9a029cd). Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md, contracts/,
quickstart.md, `.specify/memory/constitution.md`; the story extension's `red.sh`, `tdd-check.sh`, `story-config.yml`
and `tooling/speckit/bin/story-test.sh` were read to check the red-first mechanics the tasks rely on. No
`before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

Known context, not reported as findings: only `rust-randy` lands in this mission (F-2a); phase 9 is an operator
round whose principle VI wording is drafted and approved at that round (operator option a on the previous A1); the
scorecard files are not created on the feature branch (operator option a on the previous I1); the operator id in
flow records is the known hygiene dependency on triage 011.

Resolved since the previous report (e6755ad): C1 (T040 now tests the `followed_up` copy, T042 adds
`triage-status.test.mjs`), I1 (tasks, plan and quickstart keep the scorecard on fixtures), the previous G1, G2 and
G4-G8 (T003, T004, T031, T047, T051-T054 cite `data-model.md` fields), the previous A1 in tasks.md (T066), A2 (T003,
T026), I2 (fixture paths in words), I3 (phase 2 checkpoint), I4 (T037), G11 (T055, T065), G12 (T027), G13 (T045),
the previous I5 (T021 no longer `[P]`), I7 in tasks.md, and A4 (T031). Findings below are numbered afresh.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| G1 | Coverage | HIGH | data-model.md:L22-30; tasks.md:L75 (T014), L66 (T008) | The implementing task T014 names only `profile_section` and refers to "the data-model "Routing record" fields" generically. The constrained fields `RoutingRecord.paths` (sorted), `.phase`, `.profile` (an implementer) and `.rule` (`stack:<p>`, `mixed` or `unmatched`) are named only in the test task T008. Under this command, generic entity references and test-only references do not count as citations. | Name `paths`, `phase`, `profile`, `profile_section` and `rule` of data-model "Routing record" in T014. |
| G2 | Coverage | HIGH | data-model.md:L81-87; tasks.md:L181 (T049), L172 (T043) | The implementing task T049 cites data-model "Scorecard gate record" only as an entity. Its constrained layout (columns `At`, `Gate`, `Choice`, `Operator`, `HEAD`, `Note`; written only through `--approvals docs/governance/scorecard-approvals.md`; HEAD is the scorecard branch's `<base>`) is referenced only by the test task T043 ("columns"). | Name the columns and the HEAD rule of data-model "Scorecard gate record" in T049. |
| G3 | Coverage | HIGH | data-model.md:L89-96; tasks.md:L186 (T054), L174 (T045) | No task names a field of data-model "Phase measurement". T054 says "printing "Phase measurement"" and T045 says "every field of data-model "Phase measurement"". The constrained values are therefore not cited anywhere: `profile` or `"unattributed"`, `window` (commit, `"before-first"` or `"unknown"`), `rounds` or `"accepted"`, `commits` (n or `"unknown"`), `signals.*` (n or `"unknown"`), `revert_scope` (`phase` or `feature`) and `red_first_failed`. | Name these fields and their value sets in T054 (and in T045 for the test side). |
| I1 | Inconsistency | MEDIUM | tasks.md:L7-8, L44 (T002), L70 (T012), L134 (T030), L175 (T046), L205 (T061); story-config.yml:L8-9, L14 (`test_pathspec`); red.sh:L21-24; tdd-check.sh:L82 | tasks.md says each phase's test tasks "come first and are committed red (proven by `red.sh`)", and it places the `package.json` `test:scripts` edits (T002, T012, T030, T046, T061) among those test tasks. `package.json` is not in `test_pathspec`, though. A red commit that includes it is not tests-only, so `red.sh` records nothing and `tdd-check.sh` check 1 fails ("changes non-test files"). `story-test.sh` runs every tracked `*.test.mjs` anyway, so the red commit does not need the `package.json` edit. | Move the `test:scripts` tasks to the start of each phase's Implementation section, or state that they are committed after the red commit and are not part of it. |
| U1 | Underspecification | MEDIUM | tasks.md:L43 (T001), L50 (T005); story-test.sh:L41; tdd-check.sh:L69-72, L96-99; scaffold.sh:L2-4 | T001 tests the library `tooling/speckit/bin/lib/phase-paths.mjs`, which T005 creates. If the test imports the module, both the red commit and `tdd-check.sh` check 2 (final tests run against base, where the module is absent) produce `ERR_MODULE_NOT_FOUND`. `story-test.sh` classifies that as exit 2 ("unusable"), so `red.sh` reports not red and `tdd-check.sh` fails with "unusable red evidence". A `scaffold.sh` commit fixes the red commit but not check 2 against base. No task says how the red test reaches a module that does not exist yet. Phase 7's new CLIs are not affected when they are spawned as child processes (a missing entry script reports `MODULE_NOT_FOUND`, which `story-test.sh` does not match). | State in T001 how the test loads `phase-paths.mjs` so that its absence is an assertion failure (exit 1), not a load error. Examples: run it through a child process, or use a guarded dynamic import whose error text is not printed. Alternatively, record the expected `tdd-check.sh` outcome for phase 1. |
| I2 | Inconsistency | MEDIUM | plan.md:L332-336 (phase 9), L353-355 (F-1); tasks.md:L224 (T066) | plan.md still says that the orchestrator records and applies "the exact FR-031 text approved at the plan gate" (phase 9) and "the exact FR-031 text" (F-1). T066 now says that no wording is fixed before phase 9 and that the operator approves the wording in the round (operator option a on the previous A1). The plan's Fork decisions record the I1 decision but not this one. The decision itself is known context; the stale plan text is the gap. | Update plan.md phase 9 and F-1 to "the wording the operator approves in the phase 9 operator round", and add the A1 decision to Fork decisions. |
| G4 | Coverage | MEDIUM | spec.md:L590-593 (FR-015); tasks.md:L154 (T037), L189 (T057), L210 (T063) | FR-015 requires `docs/development-workflow.md`, `/ocelle-run` and `/ocelle-land` each to describe, among other things, the landing record. `/ocelle-land` gets it (T056) and the docs get it (T055). The `/ocelle-run` tasks (T037 routing, T057 scorecard steps, T063 "After a run") do not mention the landing record. | Either add the landing record (or a pointer to `/ocelle-land` and the docs) to T057, or note in FR-015's review that `/ocelle-run` refers to it. |
| I3 | Inconsistency | LOW | plan.md:L285 (phase 7 prerequisites 2, 5), L285-318 (phase 7 files), L319-331 (phase 8 files), L165-180 (test tree); tasks.md:L165, L171 (T042), L187 (T055), L212 (T065) | The plan lags tasks.md. Phase 7 lists prerequisites 2 and 5 where tasks.md lists 2, 5 and 6. The plan's file lists and test tree do not name `tooling/speckit/test/triage-status.test.mjs` (A, T042) or the `docs/development-workflow.md` edits of phases 7 and 8 (T055, T065). | Align plan phases 7 and 8 and the test tree with tasks.md. |
| I4 | Inconsistency | LOW | tasks.md:L60, L82 | Phase 2's header still says "Independent test: quickstart § 2-4". Its checkpoint says that § 2 against the real config waits for phase 4 and that § 3's lens part waits for phase 5. | Change the header to match the checkpoint (fixture-config routing, § 3 router part, § 4). |
| I5 | Inconsistency | LOW | quickstart.md:L30; contracts/route-cli.md:L13-16 | The quickstart § 2 example output omits `profile_section`, which the contract's stdout line always holds (`sha256:<hex>` or `null`). | Add `"profile_section":...` to the example. |
| A1 | Ambiguity | LOW | plan.md:L57 | The performance goals (routing under 1 s, scorecard generation under 10 s "on the repository's records") have no spec requirement and no task. The scorecard part also conflicts with the fixtures-only rule of phases 7 and 8. | Drop them, mark them informational, or restate the scorecard goal on a fixture. |
| D1 | Duplication | LOW | spec.md:L705-712 (FR-024), L663-668 (FR-030), L340-345 (US7 s12), L778 (SC-006) | The rule that no gate runs or reads the scorecard is stated in full in FR-024, FR-030, US7 s12 and SC-006. The four texts agree, so this is redundancy only. | Keep FR-024 as the canonical statement; have the others refer to it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 routing-only-by-script | Yes | T006, T014, T015, T018, T037 | engine `route` step T010/T018 |
| FR-002 path-patterns | Yes | T003, T024, T026 | `lit-lilly`/`svelte-sven` entries deferred (F-2a) |
| FR-003 phase-path-extraction | Yes | T001, T004, T005 | see U1 on T001's red test |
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
| FR-015 docs-and-skills | Partial | T033, T034, T036-T038, T055-T057, T063, T065 | `/ocelle-run` landing record (G4) |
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
| FR-031 constitution-vi | Yes | T066-T069 | operator round; plan text stale (I2) |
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
| RoutingConfiguration.default / .implementers / .specialists | data-model.md:L8-12 | T003, T026 | cited in T003; values consistent (`implementers` exactly `["implementer-ivan"]`, then `rust-randy` added to both lists) |
| RootFiles.root_files | data-model.md:L17-20 | T004, T005 | cited in T004 with the five required names |
| RoutingRecord.profile_section | data-model.md:L24-27 | T014 | cited |
| RoutingRecord.paths / .phase / .profile / .rule | data-model.md:L24-25 | T014 | generic reference only; named in test T008 (G1) |
| LandingStart start.sha | data-model.md:L32-35 | T047, T048 | cited in T047 |
| LandingRecord.feature / .pr / .phases / .landing / .followed_up / .squash / .head | data-model.md:L37-49 | T047 | cited; T040 tests "two parents" where the contract says "other than one parent" (narrower test, no contradiction) |
| TriageRecord.followed_up | data-model.md:L51-53 | T051 | cited with the `<feature-dir>/phase-<N>` format; tested by T042 |
| ReviewRound.Category / .Lens | data-model.md:L57-59 | T052 | cited |
| ReviewRound.tdd_check | data-model.md:L59-60 | T054 | cited |
| classes.json lenses.lit / lenses.svelte / area_paths / stack_lenses / required_areas | data-model.md:L64-70 | T031 | cited; T031 keeps `frontend`'s other patterns |
| classes.json finding_categories / scorecard | data-model.md:L71-72 | T053 | cited; `min_sample: 5` consistent |
| RemoteSignalSnapshot.sources | data-model.md:L74-79 | T054 | cited; no task writes the file on this branch (I1 decision) |
| ScorecardGateRecord columns | data-model.md:L81-87 | T049 | entity reference only (G2) |
| PhaseMeasurement.* | data-model.md:L89-96 | T054 | entity reference only (G3) |

tasks.md:L15 ("tasks cite `data-model.md` entities by name; the constrained fields listed there are part of each
task") is a blanket statement. Under this command it is not a field citation for any task.

**Constitution Alignment Issues:** none at CRITICAL.

- VIII (test-first): no principle conflict. Every behavioural phase (1-5, 7, 8) has red test tasks before its
  implementation. Phases 6 and 9 change only `.md` files under `docs/`, `.claude/` and `.specify/memory/`, which
  passes `tdd-check.sh`'s mechanical `docs-only` check; class `governance-security` allows kind `docs-only`. Two
  mechanics could stop a phase's red proof without breaking the principle: I1 (`package.json` in a red commit) and
  U1 (a missing module classed as unusable).
- I to VII, IX, X: no conflict found.

**Unmapped Tasks:** none. T002, T012, T030, T046 and T061 (`test:scripts`) and T019, T035, T058 and T064
(re-rendering) support their phase's stories.

**Metrics:**

- Total Requirements: 38 (FR-001..FR-032, SC-001..SC-006; SC-007 excluded as a post-merge observation)
- Total Tasks: 69 (9 phases)
- Coverage % (requirements with >=1 task): 100% (38/38; FR-015 only partly covered, see G4)
- Ambiguity Count: 1 (A1)
- Duplication Count: 1 (D1)
- Critical Issues Count: 0
- Findings by severity: critical 0, high 3, medium 4, low 5 (total 12)

### Next Actions

- No CRITICAL finding. The HIGH findings G1-G3 are citation gaps of the kind this command requires. Edit tasks.md
  manually to name the `Routing record` fields in T014, the `Scorecard gate record` columns in T049 and the
  `Phase measurement` fields in T054 (and T045).
- Before `/speckit-implement` (`/ocelle-run` phase 1), fix I1 and U1 in tasks.md, because both decide whether
  phase 1's red commit and `tdd-check.sh` pass. Move the `test:scripts` edits out of the red commit, and state how
  T001 loads `phase-paths.mjs` so that its absence is an assertion failure.
- Bring plan.md in line with the decisions already taken (I2: phase 9 and F-1 wording; I3: phase 7 prerequisites and
  file lists). Use `/speckit-plan` refinement or a manual edit, with whatever gate refresh the flow requires for a
  changed plan.
- G4: add the landing record (or a pointer) to `/ocelle-run` in T057.
- LOW findings (I4, I5, A1, D1) can go into the same edit or be left as they are.
- After the edits, run `/speckit-squad-analyze` again. The digest binds this report to the current inputs.
