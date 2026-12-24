---
analyzed_at: 2026-12-21T17:01:43Z
input_digest: sha256:d91f756a6f615441394d5c458a61685e0f7fb083f95f41f17aa1fda78a0f7c32
critical: 0
high: 0
medium: 1
low: 1
coverage: 100
---
## Specification Analysis Report

This is a fresh analysis of feature `specs/009-mission-shell-follow-ups` (class `feature`), run at 2692f09. Since the
previous report (4305ba3), 136d9b2 edited plan.md and tasks.md for I2, I3 and U1 and wrote
`reviews/plan/round-1/fixes-3.md`, and 2692f09 added `reviews/plan/round-1/verify-3.md`. spec.md, research.md,
data-model.md, quickstart.md, contracts/ and the code have not changed since 4305ba3, so the code line citations
checked in that report still hold.

Inputs: `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `quickstart.md`,
`contracts/shell-surface.md` and `.specify/memory/constitution.md`.

No `before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

### Previous findings

- **I1 (medium, plan evidence stale after the plan gate): resolved.** verify-3 re-checked all 15 round-1 findings
  against the design artifacts at 136d9b2, with 0 unresolved. `.specify/extensions/squad/scripts/status.sh --final`
  now exits 0 (`"fresh":true`, `"unresolved":0`, `"problems":[]`). The caller reports these operator decisions as
  accepted:
  - mission 014 lands first;
  - the lane merges `main` before Phase 1, outside delegated steps;
  - the landing fold starts from phase 1's `base.sha` or a later remap commit.

  approvals.md has no tasks gate row yet. When the operator answers the tasks gate (`record-gate.sh tasks ...`), that
  row carries the operator's id for these decisions, as Constitution VIII requires. This is a gate still to come, not a
  finding.
- **I2 (citations of "analysis I1"): resolved.** Every citation now names its report commit, 1627a2c for the story
  tooling and 2bc88bb for the merge of `main`: plan.md:64, :161 and :180; tasks.md:27 and :50. No bare "analysis I1"
  remains in any artifact.
- **I3 ("op 014" was a mission): resolved.** The artifacts say "mission 014" or "triage 014 (mission, branch
  `claude/tooling-story-test-suites`)". T000 checks the exit-1 rule against mission 014's spec. No "op 014" remains.
- **U1 (landing-fold base not where `/ocelle-land` reads it): partly resolved, superseded by I4 below.** The
  artifacts now say the base must be written where the landing pass reads it, but both places they name cannot carry
  it.

### The second merge of `main`

As stated by the caller, the merge that brings in triage 011 is `/ocelle-land` step 7's own `git merge --signoff
origin/main`, run after the fold (`.claude/skills/ocelle-land/SKILL.md:90-95`). The artifacts are consistent with this:

- plan.md row VII and Risks "Hygiene dependency", and tasks.md Implementation strategy step 4, require only that
  triage 011 be on main and merged before this branch lands.
- Step 7 folds first and merges after, so its fold range never contains that merge.
- Step 8 and rule 8 require `npm run hygiene` to pass on the final candidate, which is the merged commit.

U2 covers the one loose end: the plan says the passing run "is cited here".

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I4 | Inconsistency | MEDIUM | tasks.md:60-63 (T000), :454-456 (Dependencies), :497-502 (Implementation strategy step 5); plan.md:64 (row VIII), :168-171 (Risks "Merge of main before Phase 1"); vs `.specify/extensions/story/scripts/summary.sh:1-4`, `:41-50`; `.claude/skills/ocelle-run/SKILL.md:65-67` (rule 7), `:138-140`; `.claude/skills/ocelle-land/SKILL.md:51-53` (step 0), `:91` (step 7), `:103-105` (step 3) | The U1 fix tells the lane orchestrator to write the landing-fold base "in the PR body and the run summary (`summary.sh --commit`)". Neither place works as written. (1) `summary.sh` builds `runs/<feature>.md` entirely from tasks.md and the phase records and overwrites the file on each run. It has no free-text field, and `/ocelle-land` step 3 runs it again, so a hand edit would be lost. (2) `ocelle-run` rule 7 says the lane orchestrator must "never touch GitHub" beyond pushing the branch, and the operator opens the PR (`:139-140`). So T000 tells the orchestrator to do something its run skill forbids. `/ocelle-land` step 0 would therefore not find the base. Step 7 would fold from the PR base, and `fold-history.sh` would exit 2 with "history has merge commits; fold before merging main". That fails safely and changes nothing, but the task cannot be done as written. | Put the base where step 0 already reads it and the orchestrator is allowed to write: the note of the feature gate row in approvals.md. `record-gate.sh feature approve "<note>"` takes one line, at most 200 characters, without `\|`, and the row carries the operator id. Example note: "landing fold base: reviews/phase-1/base.sha or latest remap commit". Edit T000, the Dependencies line, Implementation strategy step 5 and plan.md row VIII and Risks to name that note instead of the run summary, and leave the PR body to the operator or the landing pass (`/ocelle-land` step 3, with the operator's yes). This is a planner edit; re-run the plan verify and this analysis afterwards. |
| U2 | Underspecification | LOW | plan.md:63 (row VII, "a passing hygiene run on that merged commit is required then and is cited here"), :153; tasks.md:495-496 (Implementation strategy step 4) | Row VII says the passing hygiene run on the commit that merges triage 011 "is cited here", in plan.md. That merge is `/ocelle-land` step 7's, after the fold. No task and no landing step edits plan.md then: `/ocelle-land` does not read plan.md, and a plan edit at landing would go to `planner-pim` and make verify-3 and this report stale. The check itself is not at risk, because `/ocelle-land` rule 8 and step 8 already require `npm run hygiene` to pass on the final candidate. Only where the run is cited is left open. | When plan.md is next edited (for example with I4), say that the passing run is cited in the landing record (the PR body or the landing hand-off with its CI run, `/ocelle-land` step 4.1), not in plan.md. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 explicit-shell-options | yes | T002, T006 | Exact-keys and mutual equality are regression guards; "not `Omit`" is checked by review (research R2). |
| FR-002 export-mounted-shell | yes | T002, T007, T009 | README surface table (`:34`) in T009. |
| FR-003 typed-intent-details | yes | T003, T008, T010 | Two rename probes as completion proof in T010. |
| FR-004 typed-binding-samples | yes | T004, T010 | Type-checked only (spec Edge Cases). |
| FR-005 chrome-rule-in-snapshot | yes | T012, T014, T016, T018, T020 | Both layouts, plus mutation runs. |
| FR-006 banner-latch | yes | T013, T016, T017, T019, T020 | Navigation, switch with a data change, `setClient` and recovery cases; three latch mutations. |
| FR-007 via-hop-test | yes | T030, T035 | Mutation in T035. |
| FR-008 partial-data-and-epoch-tests | yes | T031, T032, T035 | Both epoch guards mutated one at a time. |
| FR-009 route-changed-replace | yes | T022, T023, T025, T026, T027, T028 | Every row of the US4 table, including the re-selection row. |
| FR-010 remove-self-check-control | yes | T004 | |
| FR-011 stylelint-plant-entry | yes | T033, T035 | The existing entry stays. |
| FR-012 external-link-risks | yes | T034 | Docs only. |
| FR-013 test-first-gates-green | yes | T000, T005, T010, T015, T020, T024, T028, T029, T035, T036 | T000 makes `red.sh` and `tdd-check.sh` see the suites. |
| SC-001 rename-fails-gate | yes | T003, T004, T008, T010 | Two detail types probed. |
| SC-002 mutations-fail-logic-tests | yes | T020, T028, T035 | T020 runs five mutations, beyond the list in SC-002. |
| SC-003 view-derives-no-chrome | yes | T018 | Review check. |
| SC-004 active-gates-green | yes | T010, T020, T028, T036 | |

**Constrained-Field Coverage:**

data-model.md has not changed since 4305ba3, and the tasks that cite it (T002, T006, T007, T012, T013, T016, T017,
T022, T023, T025) were not touched by 136d9b2. Every row is unchanged.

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
| Banner episode (`dataLoaded`) | data-model.md:34-43 | T017 | Cited; the enter and leave transitions, and where they are evaluated, match R5 and the three mutations. |

`MountedShell` (data-model.md:21-24) lists the method signatures of an existing interface whose shape does not change.
It states no field constraints. T007 cites the entity and T002 pins its shape.

**Constitution Alignment Issues:** none of the artifacts conflict with a MUST principle.

- **VII** stays "Pending (dependency)" on triage 011. `node scripts/check-hygiene.mjs` reports the same four
  `private-repo-ref` findings as before: `approvals.md:7`, `approvals.md:8`, `reviews/spec/check-1-fixes.md:3` and
  `triage/009-mission-shell-follow-ups.md:13`. Each is in a markdown flow-record path within triage 011's scope, which
  meets the rule in row VII and T036.
- **VIII**: once mission 014 is merged, `red.sh` records the red commits, and no TDD check is relaxed. The plan
  evidence is fresh again (`status.sh --final` exits 0). The operator id for the relayed decisions goes in the tasks
  gate row.
- **IX** ("every merge" is the operator's; "agents never merge"): the repository reads this as merging into `main`.
  `/ocelle-land` step 7 has an agent run `git merge --signoff origin/main` on the branch, and rule 1's "no merge
  exception" is about the PR merge. So T000's merge of `main` into the branch, by the lane orchestrator under the
  operator's decision, is not a constitution conflict.
- **Pre-existing, outside this stage**: `spec-status.sh --final` still reports `check-2.md` stale. spec.md changed in
  d1ea1da (plan squad fixes 1), before the plan gate approved at e631fbf. No tasks-stage edit changed spec.md.

**Unmapped Tasks:** none.

- T000 serves FR-013.
- T001, T011, T021 and T029 (`base.sh`) serve FR-013 and SC-002/SC-004.
- So do the red, verify and commit steps (T005, T010, T015, T020, T024, T028, T035, T036).

**Metrics:**

- Total Requirements: 17 (FR-001–FR-013, SC-001–SC-004)
- Total Tasks: 37 (T000–T036)
- Coverage: 100% (17 of 17 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH issues. `/speckit-implement` may proceed after the tasks gate and T000.
- At the tasks gate, the operator's row in approvals.md records their acceptance of the relayed decisions with their
  id. The previous I1 is closed by verify-3.
- Fix I4 before the run ends, and in any case before the feature gate. Name the feature gate note in approvals.md
  (`record-gate.sh feature approve "<note>"`) as the place for the landing-fold base, not the run summary or the PR
  body. That needs a planner edit of tasks.md and plan.md, then a plan verify round and a re-run of
  `/speckit-squad-analyze`. Until then, whoever runs `/ocelle-land` has to be told the base by hand.
- When plan.md is next edited (U2): cite the passing hygiene run on the triage 011 merge in the landing record, not in
  plan.md.
- Re-run `/speckit-squad-analyze` after any edit to spec, plan, design or tasks, so the report's digest stays current.
