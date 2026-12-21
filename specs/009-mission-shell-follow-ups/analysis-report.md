---
analyzed_at: 2026-12-21T16:40:22Z
input_digest: sha256:f679f05994c2dcabf34f8e8cd3d9fa3e3d0f84d3b6346bb5a55e05e660a27c5e
critical: 0
high: 1
medium: 3
low: 2
coverage: 100
---
## Specification Analysis Report

Feature `specs/009-mission-shell-follow-ups` (class `feature`), analysed after `tasks.md` (1427608), plan gate
approved at 2c77d07. Inputs: `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `quickstart.md`,
`contracts/shell-surface.md`, `.specify/memory/constitution.md`. Cited code lines were checked against the branch
(`shell-controller.ts`, `snapshot.ts`, `MissionShell.svelte`, `core/host.ts`, `ui/mount.ts`, `ui/options.ts`, the
cited tests, `README.md`, the two `kitty-specs/mission-shell-01M50D2J/contracts/` documents and
`gates/plants/stylelint/plant.json`); they match. No `before_analyze` or `after_analyze` hooks are registered in
`.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:25-27, T005 (:86-93), T015 (:183-188), T024 (:272-277); plan.md:64 (row VIII), :125-127 | The story red/green tooling cannot see any test of this feature, so Phases 1–3 cannot pass the workflow's TDD check, and the tasks' fallback cannot get a phase approved. `story-config.yml` sets `test_command` to `tooling/speckit/bin/story-test.sh`, which runs only tracked `*.test.mjs` (40 files, none under `packages/mission-shell`) and cargo. Every test this feature adds or changes is `*.test.ts` under vitest or svelte-check. So `red.sh` at each red commit runs unrelated suites, gets exit 0 (or 2), and records nothing in `red-commits` (red.sh:23-31). Then `tdd-check.sh` returns `fail` with "no red commit recorded (red.sh) and no tdd-exempt.md" (:88-90) and, because the overlaid `.test.ts` files are not run on base, also "the final tests pass against the code from before the phase" (:93-100). Downstream: `speckit-story-review` step 3 makes every `fail` problem blocking; `verdict.sh:43` rejects `approved` with `tdd_check` `fail`; `units.sh:44-47` requires `pass` or `exempt` unless the operator accepted the latest round; `/ocelle-land` step 7 runs `tdd-check.sh` for every phase. tasks.md:27 says "a reviewer judges red from that output" (`evidence.md`), but no reviewer can approve a phase this way. Phase 1's red evidence is also purely svelte-check type errors, which the red/green contract (story-config.yml:3-5, story-test.sh:5-6) classes as exit 2, "unusable", even if a suite existed. A `tdd-exempt.md` is not available either: `no-behaviour` would be false for Phases 1–3. As written this is not a constitution conflict: VIII is met by a red commit committed on its own plus recorded test output on a named commit. But substituting reviewer judgement for the failing mechanical check without an operator decision would relax a quality standard (IX), and the reviewer must not do that. | Get an operator decision before `/speckit-implement`; do not leave it to the reviewer. Options: (a) a separate tooling change, landed first, that adds a `mission-shell` suite to `story-test.sh` (typecheck and `test:logic`, with type-test failures mapped to exit 1); or (b) the operator decides now that Phases 1–3 are closed through the "phase N" `accept` gate, with `reviews/phase-N/evidence.md` as the red evidence and the expected `tdd-check.json` `fail` acknowledged for landing. Record the choice in plan.md row VIII and in tasks.md:25-27. |
| I2 | Inconsistency | MEDIUM | plan.md:63 (row VII), :144-151 (Risks), :155-158 (Complexity Tracking) | The plan names three operator-id findings. `node scripts/check-hygiene.mjs` now reports four `private-repo-ref` findings: `approvals.md:7`, `approvals.md:8` (the plan-gate row added at 2c77d07), `reviews/spec/check-1-fixes.md:3` and `triage/009-mission-shell-follow-ups.md:13`. All four fall inside triage 011's scope. Each is the bare id, occurring once on its line, with no reference form (no `/` before or after it, no `.` plus a letter or digit after it). Each path matches the triage 011 rule (`^(specs\|ops)/NNN-slug/[^/]+\.md$`, `.../(reviews\|checklists)/...\.md$`, `^triage/NNN-slug\.md$`). The approved triage 011 spec (FR-002, branch head 0e8dd5b) keeps the same path rule. The triage record is unchanged since the c8ca396 revision the plan cites, but it is no longer "spec stage" (plan.md:63, :148): its spec is approved. The records stay as they are; nothing here asks for rewording. | No rewording. The next time plan.md is touched, state the rule rather than a count ("every finding is a bare id in a triage-011-scoped flow record") and update triage 011's stage. This does not block implementation; the landing condition in row VII (a passing hygiene run on the merged commit) is unchanged. |
| I3 | Inconsistency | MEDIUM | tasks.md:28-32 (Format notes), T036 (:392-396) | T036 accepts only "the three named there, plus the plan-gate line of `approvals.md`", and says "any other finding blocks". But the flow will add more bare-id lines inside triage 011's scope before T036 runs: `record-gate.sh` appends a tasks-gate row (`approvals.md:9`), and any operator acceptance writes `accepted_by: "human:<id>"` into `reviews/phase-N/operator-accepted.md` (the likely route under I1 option (b)). So T036 cannot meet its own criterion, even though nothing is wrong. | Restate the T036 criterion by rule: every remaining finding is `private-repo-ref` for the bare id, in a markdown flow record path covered by triage 011 (top level of the feature directory, `reviews/`, `checklists/`, `triage/NNN-*.md`), with no reference form; anything else blocks. |
| I4 | Inconsistency | MEDIUM | plan.md:126 (Phase 2 red evidence); tasks.md:144-146, T015 (:185-186) | The red evidence claims `test:logic` fails at the Phase 2 red commit on "latch scenarios (whole `connection.copy`, including the `setClient` case)". Two of T013's cases pass against today's code. The first is the `setClient` case: client A degraded with data, then client B degraded with nothing loaded, gives the without-data body. The second is the recovery case of US2 scenario 4. Both pass because `buildSnapshot` already picks the body from `dataLoaded(input)` on every build (`snapshot.ts:485`). Only the navigation-within-episode case (and the condition switch with a data change) is red. The recorded output therefore cannot show what T015 says it will, and the reviewer checks that each test failed in red for the right reason. | Reword plan.md row 2 and T015 so the `setClient` and recovery cases are regression guards (green at red), proven by T020's mutations ("episode kept open in `detach()`", "body from `dataLoaded(input)` every time"), the same way Phase 1 treats the exact-keys checks. Keep the navigation case as the red evidence. |
| I5 | Inconsistency | LOW | plan.md:126; tasks.md:153 (Phase 2 Touches) vs T019 (:215) | The README banner passage is cited as `:150-151` in the plan and in the Phase 2 Touches, but as `:149-151` in T019. Line 149 ("the shell hides its own chrome error and Retry") is part of what changes, so T019 is right. | Align on `:149-151` when the files are next edited. |
| C1 | Coverage | LOW | spec.md SC-001; tasks.md T010 (:123-128), quickstart.md step 1 | SC-001 says renaming "any one field of any exported detail type" consumed by an intent command fails the gate. T010 runs this for one field (`query` of `SkSearchDetail`). The other types and fields rely on T003's `@ts-expect-error` twins (which check call shapes, not a rename in the screen's type) and on review of T008's typed reads. | Have T010 also rename one field of a second type (for example `filter` of `SkFilterChangeDetail`), or have the Phase 1 review list every typed read in `shell-controller.ts` against its detail type. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 explicit-shell-options | yes | T002, T006 | Exact-keys and mutual equality are regression guards; "not `Omit`" checked by review (research R2). |
| FR-002 export-mounted-shell | yes | T002, T007, T009 | README surface table (`:34`) in T009. |
| FR-003 typed-intent-details | yes | T003, T008, T010 | See C1. |
| FR-004 typed-binding-samples | yes | T004, T010 | Type-checked only (spec Edge Cases). |
| FR-005 chrome-rule-in-snapshot | yes | T012, T014, T016, T018, T020 | Both layouts, plus mutation runs. |
| FR-006 banner-latch | yes | T013, T016, T017, T019, T020 | See I4 for red evidence. |
| FR-007 via-hop-test | yes | T030, T035 | Mutation in T035. |
| FR-008 partial-data-and-epoch-tests | yes | T031, T032, T035 | Both epoch guards mutated one at a time. |
| FR-009 route-changed-replace | yes | T022, T023, T025, T026, T027, T028 | Every row of the US4 table, including the re-selection row. |
| FR-010 remove-self-check-control | yes | T004 | |
| FR-011 stylelint-plant-entry | yes | T033, T035 | The existing entry stays. |
| FR-012 external-link-risks | yes | T034 | Docs only. |
| FR-013 test-first-gates-green | yes | T005, T010, T015, T020, T024, T028, T029, T035, T036 | See I1: the red step is not visible to the story tooling. |
| SC-001 rename-fails-gate | yes | T003, T004, T008, T010 | See C1. |
| SC-002 mutations-fail-logic-tests | yes | T020, T028, T035 | |
| SC-003 view-derives-no-chrome | yes | T018 | Review check. |
| SC-004 active-gates-green | yes | T010, T020, T028, T036 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `ShellOptions.client` | data-model.md:9 | T006 | Cited; required, matches. |
| `ShellOptions.host` | data-model.md:10 | T006 | Cited; optional (`host?`), matches. |
| `ShellOptions.mode` | data-model.md:11 | T006 | Cited; required, matches. |
| `ShellOptions.route` | data-model.md:12 | T006 | Cited; optional, matches. |
| `ShellOptions.scheduler` | data-model.md:13 | T006 | Cited; optional, matches. |
| `ShellOptions.clock` | data-model.md:14 | T006 | Cited; optional, matches. |
| `ShellOptions.copy` | data-model.md:15 | T006 | Cited; optional, matches. |
| `ShellHost.routeChanged` | data-model.md:28 | T025 | Cited; T025's signature `routeChanged?(route, change?: { readonly replace: boolean })` matches. |
| `safeRouteChanged` `replace` | data-model.md:32 | T025 (T023 test) | Cited; required parameter in both places. |
| `SnapshotInput.bannerDataLoaded` | data-model.md:45 | T016, T017 | Cited; optional ("absent means compute from data") in T016, matches. |
| `ChromeSnapshot.status` | data-model.md:49 | T016 | Cited; degraded rule matches research R4 and the spec table. |
| `ChromeSnapshot.errorMessage` | data-model.md:49 | T016 | Cited; empty under a degraded condition, matches. |
| Banner episode (`dataLoaded`) | data-model.md:34-43 | T017 | Cited; the enter and leave transitions and where they are evaluated match. |

`MountedShell` (data-model.md:21-24) lists method signatures of an existing interface (`mount.ts:9`) whose shape does
not change. It has no stated field constraints, so it is not counted as a constrained field. T007 cites the entity,
and T002 pins its shape.

**Constitution Alignment Issues:** None that conflict with a MUST principle in the artifacts as written. Two notes:

- VII (hygiene gate passes on every commit that lands) stays "Pending (dependency)" on triage 011, as the approved
  plan says. The current findings are all inside that exception's approved path scope (I2), and the branch must not
  land before the passing run on the merged commit is cited.
- VIII and IX: see I1. The red commits satisfy VIII. But accepting Phases 1–3 against a failing `tdd-check.json` is
  the operator's decision, not the reviewer's.

**Unmapped Tasks:** None. T001, T011, T021 and T029 (`base.sh`), and T005, T010, T015, T020, T024, T028, T035 and
T036 (red, verify and commit steps) serve FR-013 and SC-002/SC-004.

**Metrics:**

- Total Requirements: 17 (FR-001–FR-013, SC-001–SC-004)
- Total Tasks: 36
- Coverage: 100% (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Assessment of the two points the tasks author raised

1. **red.sh and story-test.sh do not run the mission-shell gate.** Confirmed, and the consequence is worse than
   "may not record". `red.sh` will not record any Phase 1–3 red commit. `tdd-check.sh` will report `fail` for those
   phases. With that status, `verdict.sh` and `units.sh` refuse a reviewer approval. So recording the gate output in
   `reviews/phase-N/evidence.md` is good evidence (constitution VIII), but it is not a path to completing a phase. A
   phase can only complete through an operator decision or a tooling change landed first. Finding I1, HIGH.
2. **Four operator-id findings, not three.** Confirmed: `approvals.md:8` (plan gate) is the fourth. All four are bare,
   in markdown flow-record paths, and inside triage 011's path scope (unchanged in its approved spec, FR-002). No
   record needs rewording. The plan's count is stale (I2), and the tasks' enumerated allowance will go stale again at
   the tasks gate (I3). Both are MEDIUM.

## Next Actions

- No CRITICAL issues. Resolve I1 before `/speckit-implement`: it determines whether Phases 1–3 can be completed at
  all. Ask the operator to choose option (a), a tooling change to `story-test.sh` landed first, or option (b),
  Phases 1–3 closed through the operator `accept` gate with `evidence.md` as the red evidence. Then record the choice
  in plan.md row VIII and tasks.md:25-27.
- Before implementation (cheap, recommended): edit tasks.md to restate T036's hygiene criterion by rule (I3) and to
  name the `setClient` and recovery latch cases as regression guards in T015 and plan.md row 2 (I4).
- When plan.md is next touched: state the triage 011 rule rather than a count in row VII, Risks and Complexity
  Tracking, and update triage 011's stage (I2); align the README line range (I5).
- Optional: strengthen the SC-001 check in T010 (C1).
- Re-run `/speckit-squad-analyze` after any edit to spec, plan, design or tasks, so the report's digest stays current.
