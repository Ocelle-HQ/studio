---
analyzed_at: 2026-12-21T16:55:12Z
input_digest: sha256:d0d01d9c0ea2462d49c550f777d370bfa4aa363a7c4730e197f9ff75b62c4e9d
critical: 0
high: 0
medium: 1
low: 3
coverage: 100
---
## Specification Analysis Report

This is a fresh analysis of feature `specs/009-mission-shell-follow-ups` (class `feature`), run after 0bbc54b. That
commit addressed findings I1–I5 of the previous report (2bc88bb).

Inputs: `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `quickstart.md`,
`contracts/shell-surface.md` and `.specify/memory/constitution.md`.

Cited code lines were checked again on the branch and match:

- `snapshot.ts:304`, `:309`, `:321`, `:470-472`, `:485`
- `shell-controller.ts:142-145`, `:163`, `:327-335`, `:363`, `:378`, `:481`, `:491`, `:669`, `:686`, `:742`
- `MissionShell.svelte:101-105`
- `plant.json:145-155`
- `controller.test.ts:328`
- `host.test.ts:115`, `:120`, `:124`
- `sk-filter-toggle-group.ts:12`

No `before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

### Previous findings

All five are resolved in the artifacts.

- **I1 (merge of `main` in T000).** Operator decision (a) is recorded in plan.md row VIII, in Risks ("Merge of main
  before Phase 1"), in T000 and in Dependencies. The lane orchestrator runs the merge outside any delegated step,
  after op 014 is on main and before `base.sh 1`. The landing fold starts at `reviews/phase-1/base.sha` or at a later
  remap commit. The decision is accepted, as relayed. Checked against the tooling:
  - `base.sh` records HEAD when it runs (`base.sh:20`). Phase 1's `base.sha` is therefore the merge commit or a later
    commit.
  - `fold-history.sh:48` (no merges in `base..HEAD`) and `:50-55` (no commit of `pr-base..HEAD` on main) both pass for
    a range that starts there.
  - No other story or squad script rejects merge commits or measures from the merge base with main.
  - The second merge of `main` (for triage 011, row VII) is `/ocelle-land` step 7's own merge, which follows the fold.
    It does not conflict.
- **I2.** T013 and R5 now load data within the episode before the condition switch. Today's code picks the with-data
  body from `dataLoaded(input)` (`snapshot.ts:485`), so the case fails at the red commit, as T015 requires.
- **I3.** R5 lists all three mutations and names the `setClient` and recovery cases as regression guards.
- **I4.** The rename probes are now T010 completion proof (plan.md Phase 1, research R1). They are no longer red
  evidence.
- **I5.** The Phase 1 Independent test names both probes.

### Op 014

Op 014's branch (`origin/claude/tooling-story-test-suites`) is now present in this clone, but not yet on main. It holds
only its triage record (`triage/014-story-test-ts-suites.md`, approved), so the runner's final shape cannot be
inspected yet. The record's scope matches what T000 checks:

- a mission-shell suite of vitest and `svelte-check`, under the 0/1/other exit contract;
- a rule for when a type error is exit 1;
- an offline pnpm install in `setup_command`.

The record also names two things that can affect this feature's runs:

- the vitest `unit` (browser) project may join the suite;
- the cargo flake #62 can make `tdd-check` fail at random unless suite selection keeps cargo out.

T000 requires `story-test.sh` to exit 0 at the merged commit, and to stop and ask the operator if the shape differs.
That covers both, so neither is a finding.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | MEDIUM | plan.md:64 (row VIII), :126-127 (Phases), :160-168 (Risks); research.md:23-27 (R1), :96-107 (R5); vs approvals.md:8 (plan gate at e631fbf), `reviews/plan/round-1/verify-2.md` | Since the plan gate (e631fbf), 0f58e68 and 0bbc54b have changed plan.md and research.md: the op 014 dependency, the merge exception, the Phase 1 and Phase 2 red evidence, and the R5 proof. `.specify/extensions/squad/scripts/status.sh --final` now exits 1 ("verify-2.md is stale: the design artifacts changed after it"). No plan review has checked these edits. The two operator decisions in them (op 014 first; the merge exception to `ocelle-run` 4.1) are recorded as "relayed by the orchestrator", and no record carries the operator's id (approvals.md has the spec and plan gate rows only). Constitution VIII bases acceptance on "operator decisions with the operator's id". `ocelle-run` Resume reads stale evidence as "a new review, not approval", so a resumed run would treat the plan step as incomplete. | Before or at the tasks gate, the orchestrator asks the operator to choose. (a) Run a plan verify round over the current design artifacts, so `status.sh --final` exits 0. (b) Record, in the tasks gate note (`record-gate.sh tasks approve`, which carries the operator id), that the operator accepts the post-gate plan and research edits, naming decision (a) on op 014 and decision (a) on the merge of `main`. Do not let an agent choose. |
| I2 | Inconsistency | LOW | plan.md:64 (row VIII, "analysis I1" twice), :160; tasks.md:27, :49 | Row VIII cites "operator decision (a)" on "analysis I1" for two different findings: I1 of 1627a2c (the story tooling, which op 014 resolves) and I1 of 2bc88bb (how `main` is merged). T000 and Risks cite only "analysis I1". Triage 014 also cites "I1 option (a)" for the first. A reader cannot tell which report each citation means. | When the files are next edited, qualify each citation with the report commit, for example "analysis I1 (1627a2c)" and "analysis I1 (2bc88bb)". |
| I3 | Inconsistency | LOW | plan.md:64, :154-168; tasks.md:13-14, :26-31, :44-63, :451; vs `triage/014-story-test-ts-suites.md` on `origin/claude/tooling-story-test-suites` (`decision: mission`, `class: governance-security`) | The artifacts call the dependency "op 014" and "a separate tooling lane". Its approved triage record classes it as a mission (class `governance-security`, with a spec check, lenses and a landing review), not an op. T000 names the branch, so the dependency it waits for is unambiguous and execution is unaffected. Only the name differs. The "documented" exit-1 rule that T000 checks will be in mission 014's spec. | When the files are next edited, write "triage 014 (mission, branch `claude/tooling-story-test-suites`)". In T000, check the exit-1 rule against mission 014's spec. |
| U1 | Underspecification | LOW | plan.md:64, :160-168; tasks.md:57-60, :451-453; vs `.claude/skills/ocelle-land/SKILL.md:51-53` (step 0 reads), :91 (step 7 "<latest remap commit or PR base>") | The landing-fold base exception exists only in this feature's plan.md and tasks.md. `/ocelle-land` step 0 reads `triage.ref`, `approvals.md`, the run summary and the phase reviews, and step 7 says to fold from the PR base when no phase was folded. A landing pass that follows its skill as written gets `fold-history.sh` exit 2. The error message "history has merge commits; fold before merging main" points at the wrong cause. This fails safely and changes nothing, so it is low. | When the run summary is written (`summary.sh --commit`) or the PR body is drafted, record the operator's landing-fold base (phase 1's `base.sha` or a later remap commit). The landing orchestrator then reads it in step 0. |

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

- **VII** stays "Pending (dependency)" on triage 011. `node scripts/check-hygiene.mjs` reports four
  `private-repo-ref` findings: `approvals.md:7`, `approvals.md:8`, `reviews/spec/check-1-fixes.md:3` and
  `triage/009-mission-shell-follow-ups.md:13`. Each is in a markdown flow-record path within triage 011's scope, which
  meets the rule in row VII and T036.
- **VIII**: once op 014 is merged, `red.sh` records the red commits, and no TDD check is relaxed. The recording of
  the operator's decisions is I1 above, a records gap rather than a conflict: the tasks gate record can carry the
  operator id.
- **IX** ("every merge" is the operator's; "agents never merge"): the repository reads this as merging into `main`.
  `guard-commit.sh:4,12-13` blocks merges through `gh`, and `/ocelle-land` step 7 has an agent run
  `git merge --signoff origin/main` on the branch. T000's merge of `main` into the branch, by the lane orchestrator
  under the operator's recorded exception, is therefore not a constitution conflict.
- **Pre-existing, outside this stage**: `spec-status.sh --final` reports `check-2.md` stale. spec.md changed in
  d1ea1da (plan squad fixes 1), before the plan gate approved at e631fbf. The tasks-stage edits did not change spec.md.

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
- At the tasks gate, resolve I1. The operator either asks for a plan verify round over the current design artifacts,
  or records in the tasks gate note that they accept the post-gate plan and research edits and their two decisions.
- Before landing (U1): record the landing-fold base where `/ocelle-land` reads it (the run summary or the PR body).
- When the files are next edited: I2 (qualify "analysis I1" citations with their report commit) and I3 ("op 014" is
  mission 014).
- Re-run `/speckit-squad-analyze` after any edit to spec, plan, design or tasks, so the report's digest stays current.
