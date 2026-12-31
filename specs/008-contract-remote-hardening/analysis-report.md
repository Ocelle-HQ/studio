---
analyzed_at: 2026-12-21T17:06:15Z
input_digest: sha256:676bffaf5317d2f9f63097096e135f22a2f3e434a6068c8f8b81cc6df961626f
critical: 0
high: 0
medium: 1
low: 5
coverage: 100
---

## Specification Analysis Report

Feature `specs/008-contract-remote-hardening` (class `governance-security`), analysed at 1ebe81d. Analysed: spec.md,
plan.md, tasks.md (T000–T045), research.md, data-model.md, contracts/pin-record.md, contracts/drift-exit-codes.md,
quickstart.md and the constitution. These were checked against the code and tooling they cite: `scripts/contract/*`,
`.github/workflows/contract-drift.yml`, `docs/ci.md` "Contract drift", the README sections, the story scripts
(`common.sh` `story_phase_table`, `red.sh`, `summary.sh`), `fold-history.sh`, and the `/ocelle-run` and
`/ocelle-land` skills. No `before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

Settled and not re-checked, as instructed: the operator's decisions (mission 014 lands first; the lane orchestrator
merges main before Phase 1, outside any delegated step; the landing fold starts at phase 1's `base.sha` or a later
remap commit), the triage 011 dependency, and the second merge of main after 011 as `/ocelle-land` step 7's own merge.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | MEDIUM | plan.md:67 (row VIII), plan.md:320-326 (Risks "Merge of main before Phase 1"); tasks.md:79-82 (T000), tasks.md:647-649 (Dependencies); `.specify/extensions/story/scripts/summary.sh` (writes `runs/<feature>.md` from scratch); `.claude/skills/ocelle-run/SKILL.md` rule 7; `.claude/skills/ocelle-land/SKILL.md` step 0, step 3 | Same text as the 009 finding. The plan and T000 have the lane orchestrator write the landing-fold base "in the PR body and in the run summary (`summary.sh --commit`)". Neither place works as written. `summary.sh` regenerates the whole run summary from tasks.md and the phase reviews, and `/ocelle-land` step 3 runs it again, so a hand-written line does not survive. `/ocelle-run` rule 7 says "Beyond that, never touch GitHub", so the lane cannot write the PR body; `/ocelle-land` step 3 writes it, with the operator's yes. `/ocelle-land` step 0 does read `approvals.md`. If the base is missed, the failure is fail-safe: `fold-history.sh` refuses a range that holds a merge commit (exit 2) and does not fold wrongly. | No plan or tasks edit is asked for (the squad verify cap is used up). The orchestrator is settling this in the gate notes: the landing-fold base goes in the feature's gate note in `approvals.md`, which `/ocelle-land` step 0 reads. Read T000's "PR body and run summary" sentence as meaning that gate note. |
| U2 | Underspecification | LOW | research.md:121-123; T024 (tasks.md:370-371); plan.md:201-202 (verify-remote "nothing else"); scripts/contract/remote.mjs:124 (`url = repoUrl()` default); scripts/contract/verify-remote.mjs:59; scripts/contract/update.mjs:69 | R4 says "Every call passes the url explicitly", but the two existing contract calls of `isOnUpstreamMain` (verify-remote.mjs:59, update.mjs:69) pass no url, and no task changes them. Phase 3 also restricts verify-remote.mjs to the moved functions. T024 writes the new wrapper as `isOnUpstreamMain(sha, { url })` with no default. If that is taken literally, `url` is undefined, the fetch fails, and the wrapper returns false for every main pin. The existing main-pin tests would catch this, so it is not silent. | In T024, keep the default (`isOnUpstreamMain(sha, { url = repoUrl() } = {})`). Read R4's sentence as applying to the new `ancestryOnMain` calls only. |
| U3 | Underspecification | LOW | T000 (tasks.md:71-74); `.specify/extensions/story/scripts/red.sh` (red when the run exits 1) | T000 accepts the merged commit's `story-test.sh` run if it "passes apart from the known hygiene findings". `story-test.sh` runs the tests; it is not the hygiene scan (`check-hygiene.mjs`), and the five known findings are not test failures. If any test fails at the merged base, every later `red.sh` run exits 1 and reports `"red":true`, even for a red commit whose own tests pass. That red would prove nothing. | Treat T000 as requiring `story-test.sh` to exit 0 on the merged commit. Report the hygiene scan's known findings separately, as T005 already does. |
| U4 | Underspecification | LOW | T000 (tasks.md:66-85); T005 (tasks.md:141-149); `.specify/extensions/story/scripts/common.sh` `story_phase_table` | T000 is a `- [ ]` task outside any `## Phase N:` heading. The story tooling does not count it (the phase table lists Phases 1 to 5 only), and no task commit ticks it. "Modifies: no file by hand", and T005 ticks only its own phase's tasks. So the box stays open after the work is done. | Tick T000 in T005's phase commit, together with Phase 1's tasks. |
| I1 | Inconsistency | LOW | tasks.md:266 (Phase 3 Touches) vs plan.md:201-202 and T023 (tasks.md:356-358); tasks.md:553-555 (Phase 5 Touches) vs plan.md:258-259, T043 (tasks.md:619-620) and contracts/drift-exit-codes.md:116 | Two Touches summaries in tasks.md lag the d760c9a fixes. Phase 3 says verify-remote.mjs "imports the moved functions only", while the plan and T023 import and re-export them. Phase 5 says the workflow header "names exit 5 as red until re-pinned", while the plan, T040, T043 and the contract say the header names every red exit, 1 to 5. The tasks themselves are right. | Follow the tasks (T023, T040, T043). Align the two summaries at the next edit of tasks.md. |
| I2 | Inconsistency | LOW | data-model.md:28 ("stable after its rcs"), data-model.md:29-33; T007 (tasks.md:184, `service-v9999.9999.9999-rc.9999` passes); scripts/contract/remote.mjs:29-35 (`releaseOrder`: a stable release gets rc 9999); T042 (tasks.md:605-606, "order above the pin") | `releaseOrder` gives a stable release the rc slot 9999. So `service-vX.Y.Z-rc.9999`, which the 1–4 digit bound and T007 accept, sorts equal to its stable release `service-vX.Y.Z`, not below it. With T042's rule (newer stable means it orders above the pin), a pin of `-rc.9999` would never see its own stable release, and the data model's "stable after its rcs" does not hold for that tag. This existed before this feature: the regex moves unchanged. | State the edge in data-model.md Release tag as an accepted bound, or cap `n` at 9998 for release candidates (a T007 row). Either way, the behaviour should be written down, not implied. |

### Status of the previous report's findings (a1ddc80)

- **U1 (story worktree skips the contract tests)**: resolved by decision (a). Mission 014 is a prerequisite, and T000
  merges main and checks the story run. T009, T022, T033 and T041 each require `red-phase.log` to show the phase's red
  files run, not skipped (tasks.md:24-43). On `origin/main` (753b212), the story `setup_command` is still `cargo fetch`
  only. Mission 014 has not landed yet, and T000 gates on it.
- **H1 (hygiene gate red until triage 011)**: resolved in plan.md row VII, Risks "Hygiene dependency", the tasks.md
  hygiene note and T005, T030, T037 and T045. The scan at 1ebe81d still exits 1 with five `private-repo-ref` findings.
  They are in the same five files (approvals.md:7-8, reviews/spec/check-1-fixes.md:3, reviews/spec/check-2-fixes.md:3,
  triage/008-contract-remote-hardening.md:13), and all fall within the rule the tasks give.
- **A1 (stable-line wording)**: resolved. T039 and T042 fix the exact line, and T039 changes the expectation at
  `drift.test.mjs:277` in the red commit. The current line at drift.mjs:79 and the test at :266-281 match the
  citation.
- **I1 (workflow header red set)**: resolved. The contract, R6, plan.md, T040 and T043 agree: arms {1, 2, 4, 5},
  header {1, 2, 3, 4, 5}. Only the Phase 5 Touches summary lags (new I1).
- **L1–L4**: resolved. There are re-exports instead of test edits (T010, T023). The output rules are in tasks.md:40-43.
  The digit bound is in data-model.md and T007. `lane-weights.mjs` imports `PRODUCER_LANE_WEIGHTS` from check.mjs
  (T023).

Cited code locations re-checked at 1ebe81d: remote.mjs:23-38, :124-135, :141-159; drift.mjs:15, :78-80;
check.mjs:42-45, :103-119; verify-remote.mjs:7, :16-32, :47-52, :75-82, :100-104; update.mjs:44-47, :67-85, :94-99;
cli.test.mjs:11, :53, :142, :194; check.test.mjs:15, :230-237; drift.test.mjs:266-281, :348; update.test.mjs:61,
:71-73, :96, :139; docs/ci.md:251, :262-271, :278-284, :289-295; README.md:432-447, :583-591, :641-642;
contract-drift.yml:5-7, :45-56. All match.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 fetchRef-cleans-up | Yes | T002, T003, T004, T005 | four steps plus the removal-failure case |
| FR-002 shape-and-exit-mapping-kept | Yes | T004, T005 | existing tests (FR-012) |
| FR-003 pin-carries-coreSha | Yes | T016, T020, T025, T028 | current PIN.json via the real re-pin T028 |
| FR-004 update-records-and-compares | Yes | T016, T017, T018, T023, T024, T026 | from-repo stays offline (Q1 (a)) |
| FR-005 verify-remote-shape-ancestry-weights | Yes | T032, T035 | |
| FR-006 core-HEAD-information | Yes | T032, T034, T035 | |
| FR-007 drift-exit-5 | Yes | T039, T040, T042, T043 | |
| FR-008 exit-table-consistent | Yes | T040, T042, T043, T044 | |
| FR-009 C8-tag-and-coreSha | Yes | T007, T011, T020, T025 | |
| FR-010 one-release-pattern-source | Yes | T007, T008, T010 | |
| FR-011 two-plants | Yes | T012, T027, T014, T030 | coreSha plant after T028 |
| FR-012 test-first-local-stubs | Yes | T000, T003, T009, T022, T033, T041 | red files must run (T000 prerequisite) |
| FR-013 docs | Yes | T013, T029, T036, T044 | |
| SC-001 zero-leftover-dirs | Yes | T002, T005 | |
| SC-002 verify-remote-stable-result | Yes | T032 (a), T035 | |
| SC-003 exit-5-every-run | Yes | T039, T040, T045 | |
| SC-004 C8-table-and-current-pin | Yes | T007, T020, T014, T030 | |
| SC-005 gates-green-no-network | Yes | T014, T030, T045 | hygiene green only after triage 011 is merged in (plan.md row VII) |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Pin record.tag` | data-model.md:11, Release tag :26-33 | T011 (cites), T007 (test, cites), T010 (Release tag) | 1–4 digit bound now stated and tested; rc.9999 ordering edge (I2) |
| `Pin record.coreSha` | data-model.md:13 | T025, T026, T028 (cite); T017, T020, T032, T035 (cite) | 40 lowercase hex `/^[0-9a-f]{40}$/` in T025 matches; ancestry rule matches "Core-main ancestry outcome" |
| `Pin record.retrievedAt` | data-model.md:9 | T028 (cites) | changes on re-pin only; consistent |
| `Drift outcome.Exit` / `Precedence` | data-model.md:37-44 | T042, T039 (cite) | 0–5 and 1–4 over 5 consistent |
| Core-main ancestry outcome | data-model.md:16-24 | T017, T019, T024, T026, T032, T035 (cite) | exit and message per cell consistent |

No unresolved field citations. No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:** none in the artifacts.

- VII (hygiene) is pending on triage 011 by operator decision, and the evidence rules report the known findings, never
  "clean".
- VIII (test-first) depends on mission 014, with T000 as a stop gate.
- IX ("Agents never merge; the operator merges"): the pre-Phase-1 merge of main into the feature branch is read like
  `/ocelle-land` step 7's own `git merge --signoff origin/main`, an update of the branch, not a merge into main. It is
  the operator's recorded exception to `/ocelle-run` step 4.1, and it is settled.

**Unmapped Tasks:** none. T000, T001, T006, T015, T031 and T038 (merge and `base.sh`) and the commit/verify tasks are
flow tasks of their phase.

**Metrics:**

- Total Requirements: 18 (13 FR, 5 SC)
- Total Tasks: 46 (T000–T045)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH finding. Implementation may proceed once T000's prerequisite holds: mission 014 on main and
  merged in. Mission 014 is not on main at 753b212.
- MEDIUM U1 is handled at the gates, not by a plan edit. Record the landing-fold base (phase 1's `base.sha`, or a
  later remap commit, by commit) in the feature gate note in `approvals.md`.
- LOW U2–U4, I1 and I2 can be applied while implementing, as described in each row, or folded into the next edit of
  tasks.md and data-model.md. None of them blocks a phase.
- After any edit to spec, plan, design or tasks, re-run `/speckit-squad-analyze`: this report's `input_digest` goes
  stale.
