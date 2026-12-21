---
analyzed_at: 2026-12-21T16:47:53Z
input_digest: sha256:9df0362fd869bb265223f7cfd1e5ab6cec655202ac51b3dfe083d43e7fc6024e
critical: 0
high: 1
medium: 1
low: 3
coverage: 100
---
## Specification Analysis Report

Feature `specs/009-mission-shell-follow-ups` (class `feature`), re-analysed after 0f58e68, which addressed the
findings of the previous report (1627a2c). Inputs: `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`,
`quickstart.md`, `contracts/shell-surface.md`, `.specify/memory/constitution.md`. Cited code lines were checked again
on the branch: `snapshot.ts:485`, `shell-controller.ts:327-335`, and `sk-filter-toggle-group.ts:12` (`filter: string`
in `SkFilterChangeDetail`). They match. No `before_analyze` or `after_analyze` hooks are registered in
`.specify/extensions.yml`.

Previous findings: all six are resolved in the artifacts.

- I1: operator decision (a), op 014 lands first, recorded in plan.md row VIII and Risks; T000 added. The dependency
  is accepted as the operator's decision. New finding I1 below concerns only how T000 merges it in.
- I2 and I3: plan.md row VII, Risks, Complexity Tracking, the tasks.md Format notes and T036 now state the rule
  instead of a count.
- I4: the `setClient` and recovery cases are regression guards. A third Phase 2 mutation, "episode kept open when
  the condition leaves the degraded set", proves the recovery case.
- I5: no `:150-151` citation remains.
- C1: T010 and quickstart step 1 add the `filter` rename probe.

Op 014 (`claude/tooling-story-test-suites`) is not present in this clone, so its shape could not be inspected. T000
and plan.md Risks require that shape to be checked before Phase 1 and the operator to be asked if it differs. That
is adequate, and not a finding.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:43-55 (T000), :440, :477-478; plan.md:64 (row VIII), :154-159 (Risks); vs `.claude/skills/ocelle-run/SKILL.md:126`, `tooling/speckit/bin/fold-history.sh:48`, `tooling/speckit/bin/scope-check.sh` (role `implement`) | T000 merges `main` into this branch once implementation has begun. The workflow forbids that, and its tools reject the result. (1) `ocelle-run` step 4.1 reads "no merge commits on the branch (never merge `main` during a run; `/ocelle-land` does that)". (2) `fold-history.sh:48` refuses any range that holds a merge commit ("history has merge commits; fold before merging main"). A phase fold starts at the phase's `base.sha`, which T001 writes after the merge, so phase folds still work. But the landing fold (`/ocelle-land` step 7, "<latest remap commit or PR base>") fails whenever no phase was folded, because the PR base comes before the T000 merge. (3) T000 does not say who runs it. If a delegated `implement` step runs it, `scope-check.sh implement <base>` diffs the merge against its first parent and lists every file that came from `main`. That includes at least op 014's `triage/*` record, which the `implement` role may not touch (`operator` pattern `triage/*`), so the step is rejected. The operator decided that op 014 lands first. Nobody has decided that an agent may merge `main` in the middle of a run, so the artifacts contradict the workflow they rely on. | Before `/speckit-implement`, ask the operator to record in plan.md row VIII and in T000 how the merge is done. Options: (a) a sanctioned exception. The orchestrator runs T000 outside any delegated step and before `base.sh 1`. `ocelle-run` 4.1 is then read as "no merge commit after the fold base". The landing fold must start at a remap commit or at `reviews/phase-1/base.sha`, never at the PR base. (b) An alternative the operator prefers that leaves no merge commit on the branch before landing. Do not let an agent choose. |
| I2 | Underspecification | MEDIUM | tasks.md:199-208 (T013, switch case), research.md:95-96; vs plan.md:127 (Phase 2 red evidence), tasks.md:170-173, T015 (:215-217) | The plan and T015 name "a switch between the two degraded conditions with a data change" as red evidence that `red-phase.log` must show failing. T013 and research R5 specify the switch case without a data change: "switch between `service-missing` and `contract-mismatch` within an episode → copy of the new condition, same variant". Written that way, the case passes against today's code, because `buildSnapshot` (`snapshot.ts:485`) recomputes `dataLoaded(input)`, which has not changed. T015's check then fails for a test that is correct as T013 describes it. | In T013 (and R5), spell out the switch case: degrade with nothing loaded, load data within the episode (for example by navigating), then switch condition. Expect the without-data copy of the new condition. |
| I3 | Inconsistency | LOW | research.md:98-99 (R5 Proof) vs plan.md:127, quickstart.md step 2, tasks.md T015 (:217-219), T020 (:258-262) | R5 still lists two mutations ("compute from `dataLoaded(input)` each time", "drop the close in `detach`"). It omits the third mutation, "episode kept open when the condition leaves the degraded set", which proves the recovery case. It also does not call the `setClient` and recovery cases regression guards, as the other three artifacts now do. | Add the third mutation and the regression-guard note to R5 when research.md is next edited. |
| I4 | Inconsistency | LOW | plan.md:126 (Phase 1 "Red evidence" column), research.md:23-25 vs tasks.md T005 (:109-117), T010 (:147-154) | The plan and R1 list the `query` and `filter` rename probes, which must fail in `shell-controller.ts`, as Phase 1 red evidence. At the red commit the controller's field reads are still untyped (`text(detail: unknown, name)`, before T008), so neither probe can fail there. The tasks run them correctly, after implementation, in T010. | When the plan is next touched, move the rename probes from "Red evidence" to the phase's completion proof (T010). |
| I5 | Inconsistency | LOW | tasks.md:63-65 (Phase 1 Independent test) vs T010 (:148-153), quickstart.md step 1 (:14-17) | The Phase 1 Independent test still names only the `query` probe. T010 and quickstart step 1 now run two probes (`query`, then `filter`). | Name both probes, or refer to quickstart step 1. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 explicit-shell-options | yes | T002, T006 | Exact-keys and mutual equality are regression guards; "not `Omit`" is checked by review (research R2). |
| FR-002 export-mounted-shell | yes | T002, T007, T009 | README surface table (`:34`) in T009. |
| FR-003 typed-intent-details | yes | T003, T008, T010 | Two rename probes in T010 (see I4 and I5). |
| FR-004 typed-binding-samples | yes | T004, T010 | Type-checked only (spec Edge Cases). |
| FR-005 chrome-rule-in-snapshot | yes | T012, T014, T016, T018, T020 | Both layouts, plus mutation runs. |
| FR-006 banner-latch | yes | T013, T016, T017, T019, T020 | Navigation, switch, `setClient` and recovery cases; three mutations (see I2 and I3). |
| FR-007 via-hop-test | yes | T030, T035 | Mutation in T035. |
| FR-008 partial-data-and-epoch-tests | yes | T031, T032, T035 | Both epoch guards mutated one at a time. |
| FR-009 route-changed-replace | yes | T022, T023, T025, T026, T027, T028 | Every row of the US4 table, including the re-selection row. |
| FR-010 remove-self-check-control | yes | T004 | |
| FR-011 stylelint-plant-entry | yes | T033, T035 | The existing entry stays. |
| FR-012 external-link-risks | yes | T034 | Docs only. |
| FR-013 test-first-gates-green | yes | T000, T005, T010, T015, T020, T024, T028, T029, T035, T036 | T000 makes `red.sh` see the suites (see I1 for the merge itself). |
| SC-001 rename-fails-gate | yes | T003, T004, T008, T010 | Two detail types probed. |
| SC-002 mutations-fail-logic-tests | yes | T020, T028, T035 | T020 runs five mutations, beyond the list in SC-002. |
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
| `ShellHost.routeChanged` | data-model.md:28 | T025 | Cited; signature matches. |
| `safeRouteChanged` `replace` | data-model.md:32 | T025 (T023 test) | Cited; required parameter in both places. |
| `SnapshotInput.bannerDataLoaded` | data-model.md:45 | T016, T017 | Cited; optional ("absent means compute from data") in T016, matches. |
| `ChromeSnapshot.status` | data-model.md:49 | T016 | Cited; degraded rule matches research R4 and the spec table. |
| `ChromeSnapshot.errorMessage` | data-model.md:49 | T016 | Cited; empty under a degraded condition, matches. |
| Banner episode (`dataLoaded`) | data-model.md:34-43 | T017 | Cited; the enter and leave transitions, and where they are evaluated, match. The third mutation targets the "condition leaves the set" exit. |

`MountedShell` (data-model.md:21-24) lists method signatures of an existing interface whose shape does not change.
It has no stated field constraints. T007 cites the entity and T002 pins its shape.

**Constitution Alignment Issues:** none in the artifacts conflict with a MUST principle.

- VII stays "Pending (dependency)" on triage 011. `node scripts/check-hygiene.mjs` reports four `private-repo-ref`
  findings: `approvals.md:7`, `approvals.md:8`, `reviews/spec/check-1-fixes.md:3` and
  `triage/009-mission-shell-follow-ups.md:13`. Each is in a markdown flow-record path within triage 011's scope,
  which meets the rule now stated in row VII and T036.
- VIII: with op 014 merged, `red.sh` records the red commits. No TDD check is relaxed (plan.md Complexity Tracking).
- IX ("every merge" is the operator's; "agents never merge"): the repository reads this as merging into `main`.
  `guard-commit.sh:4,13` blocks merges through `gh`, and `/ocelle-land` itself has an agent run
  `git merge --signoff origin/main` on the branch. So T000's merge of `main` into the branch is not a constitution
  conflict. It is a workflow conflict, I1, and it needs the operator's decision, not an agent's.

**Unmapped Tasks:** none. T000 serves FR-013. T001, T011, T021 and T029 (`base.sh`) and the red, verify and commit
steps (T005, T010, T015, T020, T024, T028, T035, T036) serve FR-013 and SC-002/SC-004.

**Metrics:**

- Total Requirements: 17 (FR-001–FR-013, SC-001–SC-004)
- Total Tasks: 37 (T000–T036)
- Coverage: 100% (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issues.
- Resolve I1 before `/speckit-implement`. Ask the operator how T000's merge of `main` is sanctioned: who runs it,
  that it runs before `base.sh 1`, and the fold base for landing. Record the answer in plan.md row VIII and T000.
- Before Phase 2's red commit (cheap, recommended), fix I2: edit T013 (and research R5) so the condition-switch case
  includes a data change within the episode.
- When the files are next edited: I3 (R5 mutation list), I4 (rename probes are completion proof, not red evidence),
  I5 (Phase 1 Independent test names both probes).
- Re-run `/speckit-squad-analyze` after any edit to spec, plan, design or tasks, so the report's digest stays current.
