---
analyzed_at: 2026-12-21T17:30:09Z
input_digest: sha256:1b32ae37ca66403f029f2e5dfec1c090f2682bbd5242f879e9a9b1e7d555b872
critical: 1
high: 11
medium: 8
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/001-stack-specialist-implementers` (tasks.md as committed at 70624d6). Inputs: spec.md, plan.md,
tasks.md, research.md, data-model.md, contracts/, quickstart.md, `.specify/memory/constitution.md`. No
`before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

Known context, not reported as findings: only `rust-randy` lands in this mission (F-2a), so US5 s3/s4 for
`lit-lilly`/`svelte-sven` are deferred on purpose; phase 9 is an operator round the orchestrator applies (F-1a); the
operator id in flow records is the known hygiene dependency on triage 011.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | tasks.md:L174 (T050), L170 (T046), L161 (T040); spec.md:L338-339 (US7 s11), L635-640 (FR-028); constitution.md:L65-67 (VIII) | Two behaviour changes in phase 7 have no red test task. T050 adds a `followed_up` format check to `tooling/speckit/extensions/triage/scripts/status.sh`, but there is no triage status test in `tooling/speckit/test/` and no phase 7 test task names it. T046's `write` copies `followed_up` from the triage record into `landing.json` (US7 s11, FR-028), but T040 does not test that copy, and T044 only covers the scorecard reading the field. Constitution VIII says behaviour changes start with a failing test committed on its own. | Add red test tasks to phase 7 for the `status.sh` rejection of a malformed `followed_up` (in a new triage status test, added to `test:scripts`) and for `landing-record.mjs write` copying `followed_up` (in T040). |
| I1 | Inconsistency | HIGH | tasks.md:L178 (T054), L204 (T064), L183, L205; plan.md:L315-316, L328; spec.md:L657-668 (FR-030); data-model.md:L77-79 | In T054 and T064 the implementer generates and commits `docs/governance/profile-scorecard.md` on the feature branch, and T054 creates `docs/governance/remote-signals.json` by hand. The phase 7 checkpoint runs `profile-scorecard.mjs check` against the repository's records. This conflicts with three sources. data-model says the snapshot is "Written only by `profile-scorecard.mjs refresh`". FR-030 says the orchestrator runs refresh and regeneration and commits both files only after an operator gate, on a branch that touches only those files. FR-030 also says check mode is run "on demand" by the orchestrator or operator, and is not a gate. Neither the spec nor the plan defines an exception for creating these files the first time. | Pick one: (a) state an explicit first-creation exception in FR-030 and data-model (who writes the empty snapshot, on which branch, and that the phase checkpoint is not a gate); or (b) drop T054/T064 and leave the first scorecard to the gated scorecard branch after landing. Then align plan phases 7/8. |
| G1 | Coverage | HIGH | data-model.md:L6-15; tasks.md:L40 (T003), L109 (T026), L91 (T023) | Constrained fields `RoutingConfiguration.default`, `.implementers` and `.specialists` (default `implementer-ivan`; subset of the fixed set, no duplicates; profile unique, not default; patterns non-empty, no `..`, no leading `/`) have no implementing task that cites `data-model.md` with the `Entity.field`. T003 cites only `contracts/routing-config.md`. | Add `data-model.md` Routing configuration.`default`/`implementers`/`specialists` citations to T003 and T026. |
| G2 | Coverage | HIGH | data-model.md:L17-20; tasks.md:L41 (T004), L42 (T005) | Constrained field `RootFiles.root_files` (string[], includes the five names, read only via `phase-paths.mjs`) has no `data-model.md` `Entity.field` citation in T004 or T005. | Cite `data-model.md` Root files.`root_files` in T004 and T005. |
| G3 | Coverage | HIGH | data-model.md:L22-30; tasks.md:L67 (T014), L68 (T015) | Constrained fields `RoutingRecord.paths` (sorted), `.phase`, `.profile` (implementer), `.profile_section` (`sha256:<hex>` or null) and `.rule` (enum) have no `data-model.md` `Entity.field` citation. T014 cites only `contracts/route-cli.md`. | Cite `data-model.md` Routing record fields in T014 (and T008 for the test side). |
| G4 | Coverage | HIGH | data-model.md:L32-49; tasks.md:L170 (T046) | Constrained fields `LandingRecord.feature`, `.pr`, `.phases`, `.landing`, `.followed_up`, `.squash` and `.head`, and the landing start `start.sha`, have no `data-model.md` `Entity.field` citation. T046 cites only `contracts/landing-record.md`. | Cite `data-model.md` Landing record fields in T046. |
| G5 | Coverage | HIGH | data-model.md:L51-53; tasks.md:L174 (T050) | Constrained field `TriageRecord.followed_up` (`<feature-dir>/phase-<N>` list; `status.sh` rejects a malformed value) has no `data-model.md` citation and no contract citation in T050. | Cite `data-model.md` Triage record addition.`followed_up` in T050 and state the format there. |
| G6 | Coverage | HIGH | data-model.md:L55-60; tasks.md:L175 (T051), L177 (T053) | Constrained fields `ReviewRound.Category` (from `finding_categories`), `.Lens` (one of the round's `lenses`) and `.tdd_check` (`pass`/`fail`/`exempt`/`unavailable`) have no `data-model.md` `Entity.field` citation. | Cite `data-model.md` Review round addition fields in T051 and T053. |
| G7 | Coverage | HIGH | data-model.md:L62-72; tasks.md:L130 (T031), L176 (T052) | The `classes.json` constrained fields have no `data-model.md` `Entity.field` citation: `lenses.lit`, `lenses.svelte`, `area_paths` (`lit`, `svelte`, `frontend` exclusions), `stack_lenses`, `classes.cross-runtime-contract.required_areas` (nested any-of), `finding_categories` and `scorecard` (`min_sample: 5`, `repository`). T031 cites research R5 only. | Cite `data-model.md` Governance additions fields in T031 and T052. |
| G8 | Coverage | HIGH | data-model.md:L74-79; tasks.md:L177 (T053), L178 (T054) | Constrained field `RemoteSignalSnapshot.sources` (`{read:false}` or `{read:true, reruns, flaky}`, keyed by 40-hex SHA, written only by refresh) has no `data-model.md` `Entity.field` citation in T053 or T054. | Cite `data-model.md` Remote-signal snapshot.`sources` in T053 (and resolve I1 for T054). |
| G9 | Coverage | HIGH | data-model.md:L81-87; tasks.md:L172 (T048) | The `ScorecardGateRecord` layout and custody (`At`/`Gate`/`Choice`/`Operator`/`HEAD`/`Note` columns; written only by `record-gate.sh --approvals`; first commit of the scorecard branch) have no `data-model.md` citation in T048. | Cite `data-model.md` Scorecard gate record in T048. |
| G10 | Coverage | HIGH | data-model.md:L89-96; tasks.md:L177 (T053) | Constrained fields of `PhaseMeasurement` (the `measure` output) have no `data-model.md` `Entity.field` citation: `profile` or `"unattributed"`; `window` (commit, `"before-first"` or `"unknown"`); `rounds` or `"accepted"`; `commits` (n or `"unknown"`); `signals.*` (n or `"unknown"`); `revert_scope` (`phase` or `feature`). | Cite `data-model.md` Phase measurement fields in T053. |
| A1 | Ambiguity | MEDIUM | tasks.md:L215 (T065), L216 (T066); plan.md:L330-334; spec.md:L726-736 (FR-031); approvals.md (plan gate row) | T065/T066 apply "the exact FR-031 text approved at the plan gate", but no artifact holds the amended wording of principle VI. FR-031 states requirements, and the plan gate approved plan.md, which has no wording. The operator round therefore has no fixed text to quote, and the reviewer (T068) can only judge against the requirement. | Either put the proposed principle VI text and version lines in plan.md (or a phase 9 operator-round input) before phase 9, or reword T065 to "the text the operator approves in the operator round". |
| A2 | Ambiguity | MEDIUM | tasks.md:L40 (T003), L109 (T026); data-model.md:L11; contracts/routing-config.md:L10, L45-47; research.md:L130-132 | T003 creates `routing.json` with "`implementers` set", which could be read as the full fixed set {ivan, randy, lilly, sven}. Phase 3's check 10 (T023) fails when an entry exists without its agent file. T026 adds only "the `rust-randy` entry", but the contract requires adding `rust-randy` to both `implementers` and `specialists`. | Say in T003 that `implementers` is `["implementer-ivan"]`; say in T026 that `rust-randy` is added to `implementers` and `specialists`. |
| I2 | Inconsistency | MEDIUM | tasks.md:L11-12, L104 (T024), L123 (T027), L130 (T031); spec.md:L492-500 (FR-003); research.md:L37-45 | tasks.md says every path is under `tooling/`, `.claude/`, `.specify/`, `docs/` or `package.json`, so phases 1-8 route `unmatched`. Under FR-003, though, the backticked fixture examples are phase paths: `crates/`, `apps/desktop/src-tauri/` (T024), `crates/**`, `packages/new-pkg/x.ts` (T027), `packages/**` (T031). Once phase 4 configures `rust-randy`, phase 5 routes `mixed`, not `unmatched`; the profile is still `implementer-ivan`. Phase 5's `review-plan.mjs phase 5` also adds `rust-host`, with no Rust work in the phase. FR-003 has no way to mark example paths in task prose. | Correct the tasks.md routing note (phase 5 `mixed`; phases 4 and 5 get `rust-host` from fixture paths), or rewrite fixture paths in T024/T027/T031 so they are not path tokens. Consider an FR-003 note on fixture paths in task prose. |
| I3 | Inconsistency | MEDIUM | tasks.md:L74 (phase 2 checkpoint), L111; quickstart.md:L24-41 | The phase 2 checkpoint requires quickstart § 2-4 to pass. § 2 expects a Rust phase to route to `rust-randy`, which is configured only in phase 4 (the phase 4 checkpoint repeats § 2). § 3 expects `review-plan.mjs phase 2` to exit 1, but `phase N` is added only in phase 5 (T032). | Limit the phase 2 checkpoint to the § 2 fixture-config cases, § 3's router part and § 4. Or reference the test suites instead of quickstart sections. |
| I4 | Inconsistency | MEDIUM | tasks.md:L212 (phase 9), L146 (T037), L71 (T018); plan.md:L330-332; contracts/route-cli.md:L8-11 | Phase 9 is "Not routed (no `route.json`)". After phase 6, `/ocelle-run` § 4 runs `$S/route.sh N` for every open phase listed by `units.sh` (T037). After phase 2, the `studio-story` workflow has a `route` step for every phase (T018). Neither task says to skip an operator-round phase, so phase 9 would get a `route.json` (`implementer-ivan`, `unmatched`). The operator round itself is known context; the missing skip is the gap. | Have T037 (and the workflow or its docs) state how an operator-round phase skips `route.sh`, or accept a `route.json` for phase 9 and update tasks.md L212 and the plan. |
| G11 | Coverage | MEDIUM | spec.md:L590-603 (FR-015); tasks.md:L145 (T036), L179-180 (T055, T056) | FR-015 requires `docs/development-workflow.md` to describe the landing record, among others. The landing record, `followed_up`, the `Category`/`Lens` columns and the scorecard roles come in phase 7. The only task that edits `docs/development-workflow.md` is T036 (phase 6), which does not mention the landing record, and no phase 7/8 task edits that file. | Add a phase 7 (or 8) task that updates `docs/development-workflow.md` for the landing record, the `squash`/`scorecard` roles and the scorecard steps. |
| G12 | Coverage | MEDIUM | spec.md:L204-207 (US4 s5); tasks.md:L14-15, L123 (T027); plan.md:L253 | Plan phase 5 lists US4 s5, but T027 does not cite it. tasks.md L14-15 also defers "the specialist halves of ... US4 s5 that need those profiles", yet US4 s5's precondition is that `lit-lilly` is *not* configured. That is this mission's real state, and the scenario needs no profile. | Add US4 s5 to T027 explicitly, and remove US4 s5 from the deferral note in tasks.md L14-15. |
| G13 | Coverage | MEDIUM | tasks.md:L165 (T044); spec.md:L617-619 (FR-017), L470-473 (Edge Cases), L773-775 (SC-004) | T044 lists US7 s1-s18 but does not name three behaviours the spec requires: an unknown `Category` value counted as "uncategorized" and listed with its finding ID (FR-017); a phase accepted without approval shown as such (Edge Cases); and output that does not depend on "whatever other refs exist locally" (SC-004, FR-030). | Add these cases to T044. |
| I5 | Inconsistency | LOW | tasks.md:L85-86 (T020, T021), L23 | T021 is marked `[P]` but edits `tooling/speckit/test/sync-check.test.mjs`, the same file as T020; `[P]` is defined as "different files". | Drop `[P]` from T021 or move its test case to a separate file. |
| I6 | Inconsistency | LOW | quickstart.md:L28-30; contracts/route-cli.md:L13-16 | The quickstart § 2 example output omits `profile_section`, but the contract's stdout line always includes it (`sha256:<hex>` or `null`). | Add `"profile_section":...` to the quickstart example. |
| I7 | Inconsistency | LOW | tasks.md:L157, L179-180 (T055, T056), L231-232 | Phase 7 lists prerequisites 2 and 5 only, but T055/T056 edit the `/ocelle-land` and `/ocelle-run` skills that phase 6 rewrites (T037, T038). This is safe only because phases run in number order. | Add phase 6 to phase 7's prerequisites. |
| A3 | Ambiguity | LOW | plan.md:L55 | Performance goals (routing under 1 s, scorecard generation under 10 s) have no spec requirement and no task that measures them. | Either drop them as informational or add a timing assertion to the routing and scorecard tests. |
| A4 | Ambiguity | LOW | tasks.md:L130 (T031); data-model.md:L65-67; research.md:L77-79 | T031 says "`frontend` = `packages/**` minus the two packages". data-model and R5 keep `frontend`'s other patterns (`apps/storybook/**`, `eslint-rules/**`, `stylelint.config.mjs`, `eslint*.mjs`). Read literally, T031 could drop them. | Reword T031: "add the two `!` exclusions to `frontend`'s patterns". |
| D1 | Duplication | LOW | spec.md:L705-712 (FR-024), L663-668 (FR-030), L340-345 (US7 s12), L778 (SC-006) | The rule that no gate runs or reads the scorecard is stated in full in FR-024 and again in FR-030, US7 s12 and SC-006. The texts agree, so this is only redundancy. | Keep FR-024 as the canonical statement and have FR-030 refer to it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 routing-only-by-script | Yes | T006, T014, T015, T018, T037 | engine `route` step T010/T018 |
| FR-002 path-patterns | Yes | T003, T024, T026 | `lit-lilly`/`svelte-sven` entries deferred (F-2a) |
| FR-003 phase-path-extraction | Yes | T001, T004, T005, T006 | see I2 on fixture paths |
| FR-004 three-rules | Yes | T006, T014 | |
| FR-005 json-output-exit-codes | Yes | T006, T008, T014 | |
| FR-006 refusals | Yes | T007, T014 | |
| FR-007 routing-test-first | Yes | T006-T009 | |
| FR-008 profile-structure | Yes | T020, T022, T023, T025 | |
| FR-009 contract-byte-check-plant | Yes | T020, T021, T023 | |
| FR-010 specialist-names-in-check-9 | Yes | T020, T023 | |
| FR-011 same-tools-procedures | Yes | T023, T025 | |
| FR-012 lit-svelte-lenses-areas | Yes | T027, T028, T031, T034 | |
| FR-013 phase-lenses | Yes | T027, T032, T033 | US4 s5 not cited (G12) |
| FR-014 verdict-rejects-implementer | Yes | T029 | regression |
| FR-015 docs-and-skills | Partial | T033, T034, T036-T038, T055, T056, T062 | landing record not in development-workflow.md (G11) |
| FR-016 measurement-inputs | Yes | T044, T053 | |
| FR-017 category-lens-columns | Yes | T044, T051, T052, T053 | unknown-category case (G13) |
| FR-018 post-merge-signals | Yes | T044, T053 | |
| FR-019 deterministic-regenerate-check | Yes | T044, T053, T054 | |
| FR-020 n-and-min-sample | Yes | T044, T052, T053 | |
| FR-021 attribution-only-routed | Yes | T044, T053 | |
| FR-022 amendment-candidates | Yes | T058, T061 | |
| FR-023 after-a-run-procedure | Yes | T062 | prose, verified by review |
| FR-024 no-gate-reads-scorecard | Yes | T059, T060 | |
| FR-025 scorecard-not-review-input | Yes | T051, T062 | prose, verified by review |
| FR-026 amendment-windows | Yes | T008, T013, T058, T061 | |
| FR-027 routing-record | Yes | T008, T009, T011, T014-T016, T037, T038 | |
| FR-028 followed-up-phase | Yes | T046, T050 | no red test (C1) |
| FR-029 signal-values-unattributed | Yes | T044, T053 | |
| FR-030 committed-inputs-only | Yes | T044, T053, T056 | first creation conflicts (I1) |
| FR-031 constitution-vi | Yes | T065-T068 | operator round (F-1a); wording (A1) |
| FR-032 landing-record | Yes | T040, T041, T046, T047, T055 | |
| SC-001 routing-fixture-cases | Yes | T006, T007, T008 | |
| SC-002 contract-plant | Yes | T020, T021 | |
| SC-003 non-implementer-stops | Yes | T007 | |
| SC-004 scorecard-determinism | Yes | T044 | other local refs not named (G13) |
| SC-005 n-and-insufficient-data | Yes | T044 | |
| SC-006 no-gate-reads-metrics | Yes | T059 | |
| SC-007 first-rust-op-to-randy | n/a | n/a | post-merge observation, excluded from the denominator |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| RoutingConfiguration.default / .implementers / .specialists | data-model.md:L8-12 | T003, T026 | no data-model citation (G1); T003 "implementers set" ambiguous (A2) |
| RootFiles.root_files | data-model.md:L17-20 | T004, T005 | no data-model citation (G2); T001 paraphrase consistent |
| RoutingRecord.paths / .phase / .profile / .profile_section / .rule | data-model.md:L22-30 | T014, T015 | no data-model citation (G3); T008 consistent |
| LandingStart start.sha | data-model.md:L32-35 | T046, T047 | no data-model citation (G4) |
| LandingRecord.feature / .pr / .phases / .landing / .followed_up / .squash / .head | data-model.md:L37-49 | T046 | no data-model citation (G4); T040 tests "two parents" where the contract says "other than one parent" (narrower test, no contradiction) |
| TriageRecord.followed_up | data-model.md:L51-53 | T050 | no data-model citation (G5); no test (C1) |
| ReviewRound.Category / .Lens / .tdd_check | data-model.md:L55-60 | T051, T053 | no data-model citation (G6) |
| classes.json lenses.lit / lenses.svelte / area_paths / stack_lenses / required_areas / finding_categories / scorecard | data-model.md:L62-72 | T031, T052 | no data-model citation (G7); T031 wording on `frontend` (A4) |
| RemoteSignalSnapshot.sources | data-model.md:L74-79 | T053, T054 | no data-model citation (G8); T054 hand-creation contradicts "written only by refresh" (I1) |
| ScorecardGateRecord columns | data-model.md:L81-87 | T048 | no data-model citation (G9) |
| PhaseMeasurement.profile / .window / .rounds / .commits / .signals / .red_first_failed | data-model.md:L89-96 | T053 | no data-model citation (G10) |

No task cites `data-model.md` with an `Entity.field` identity. Most implementing tasks cite a contract
(`contracts/routing-config.md`, `route-cli.md`, `landing-record.md`, `scorecard-cli.md`) that restates the same
constraints, so the practical risk is lower than the count suggests. Under this command's rule, however, a
contract citation is not a field citation.

**Constitution Alignment Issues:**

- VIII (test-first): C1. The `followed_up` validation in `status.sh` (T050) and the `followed_up` copy in
  `landing-record.mjs write` (T046, US7 s11) have no red test task.
- I to VII, IX, X: no conflict found. Phases 6 and 9 change only `.md` files, so `tdd-exempt.md` kind `docs-only`
  passes `tdd-check.sh`'s mechanical check. Phase 9 is applied by the orchestrator and reviewed by
  `reviewer-renata` (F-1a). `scope-check.sh implement` already denies `.specify/memory/constitution.md`.

**Unmapped Tasks:** none. T002, T012, T030, T045 and T060 (adding suites to `test:scripts`) and T019, T035, T057 and
T063 (re-rendering) are supporting tasks of their phase's stories.

**Metrics:**

- Total Requirements: 38 (FR-001..FR-032, SC-001..SC-006; SC-007 excluded as a post-merge observation)
- Total Tasks: 68 (9 phases)
- Coverage % (requirements with >=1 task): 100% (38/38; FR-015 only partly covered, see G11)
- Ambiguity Count: 4 (A1-A4)
- Duplication Count: 1 (D1)
- Critical Issues Count: 1 (C1)
- Findings by severity: critical 1, high 11, medium 8, low 6 (total 26)

### Next Actions

- Resolve the CRITICAL finding before `/speckit-implement` (`/ocelle-run` phase 1): edit tasks.md manually so that
  phase 7 has red test tasks for `status.sh`'s `followed_up` check and for `landing-record.mjs write` copying
  `followed_up` (C1).
- Resolve I1 by an explicit decision. Either add a first-creation exception to FR-030 and data-model (run
  `/speckit-specify` refinement or `/speckit-plan` to adjust), or drop T054/T064 and the phase 7/8 checkpoints that
  run `check` on the repository's records.
- G1-G10: edit tasks.md manually so that each implementing task cites the `data-model.md` entity and field it
  implements (T003, T004, T005, T014, T026, T031, T046, T048, T050, T051, T052, T053).
- MEDIUM: fix the tasks.md routing note and fixture-path tokens (I2), the phase 2 checkpoint (I3) and phase 9's
  routing (I4); add the `docs/development-workflow.md` landing-record task (G11), US4 s5 in T027 (G12) and the T044
  cases (G13); reword T003/T026 (A2); and provide or redefine the FR-031 wording (A1).
- LOW findings can be addressed in the same tasks.md edit or left as they are.
- After the edits, run `/speckit-squad-analyze` again. The digest binds this report to the current inputs, so any
  edit makes it stale.
