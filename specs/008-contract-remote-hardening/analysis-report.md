---
analyzed_at: 2026-12-21T17:30:00Z
input_digest: sha256:d9bc1ba5b0404576febda117b63e9eeacf5caaf4889efe7c422be590cc57b4f7
critical: 0
high: 2
medium: 2
low: 4
coverage: 100
---

## Specification Analysis Report

Feature `specs/008-contract-remote-hardening` (class `governance-security`). Analysed: spec.md, plan.md, tasks.md
(T001–T045), research.md, data-model.md, contracts/pin-record.md, contracts/drift-exit-codes.md, quickstart.md and
the constitution. These were checked against the code they cite: `scripts/contract/*`,
`.github/workflows/contract-drift.yml`, `tooling/speckit/bin/story-test.sh`, `tooling/speckit/bin/missing-deps.mjs`,
`.specify/extensions/story/scripts/{red,tdd-check,common}.sh` and `story-config.yml`. No `before_analyze` or
`after_analyze` hooks are registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | HIGH | tasks.md:23-28, T009 (tasks.md:141-146), T022 (tasks.md:290-296), T033 (tasks.md:427-432); tooling/speckit/bin/story-test.sh:23-36; .specify/extensions/story/scripts/common.sh:111-142; .specify/extensions/story/story-config.yml (`setup_command`) | `red.sh` and `tdd-check.sh` run `story-test.sh` in a fresh detached worktree, and its `setup_command` only runs `cargo fetch`. That worktree has no `node_modules`. `story-test.sh` probes each file with `missing-deps.mjs` and SKIPS any file whose static import graph needs an npm package that is not installed. Through `check.mjs` (`yaml`) and `generate.mjs`/`validate.mjs` (`@apidevtools/json-schema-ref-parser`, `openapi-typescript`, `ajv`, `ajv-formats`), 12 of the 14 tracked `scripts/contract/*.test.mjs` files are SKIPPED, including `check.test.mjs`, `cli.test.mjs` and `update.test.mjs`. Only `bulk.test.mjs` and `drift.test.mjs` run, plus the new `remote.test.mjs` and `contract-drift-workflow.test.mjs`, which import no npm package. Effect on the phases: Phase 2's only red file (`check.test.mjs`) is skipped, so `red.sh 2 phase` cannot report `"red":true` (T009). Phase 4's only red file (`cli.test.mjs`) is skipped, so T033 cannot either. Phase 3 is red only through `remote.test.mjs` (T019): the red tests of T016–T018, T020 and T021 never appear failing in `red-phase.log`. `tdd-check.sh`'s "final tests on base" check also passes vacuously for Phases 2 and 4, which tdd-check reports as a failure. Skipped never counts as red (story-test.sh header). Phases 1 and 5 are unaffected. | Decide before `/speckit-story-implement` phase 2. Option (a): a tooling change outside this feature, so that the story worktree gets the lockfile's packages (for example a `setup_command` that also runs an offline `pnpm install --frozen-lockfile`). Option (b): amend plan and tasks so that each phase's red assertions live in, or are also mirrored in, a test file with no npm imports. For Phase 2, for example, the tag table could go through a namespace import of `common.mjs` (`isReleaseTag`), alongside the `check.test.mjs` table. Option (c): an operator-recorded exception for the phases whose red cannot be recorded. Whichever is chosen, make tasks.md:23-28 state which red files `red.sh` actually runs. |
| H1 | Constitution Alignment | HIGH | plan.md:287 (Risks: "triage 011 … no overlap with these paths"); spec.md SC-005; tasks.md:32-33, T005, T014, T030, T037, T045; `node scripts/check-hygiene.mjs` on 75ad308 | On this branch the hygiene scan exits 1 with 5 `private-repo-ref` findings (value withheld). They are in `approvals.md:7-8`, `reviews/spec/check-1-fixes.md:3`, `reviews/spec/check-2-fixes.md:3` and `triage/008-contract-remote-hardening.md:13`. All five are markdown flow records, and their paths match feature 011's FR-002 path rule (`^triage/[0-9]{3,}-…\.md$`, `^(specs\|ops)/…/[^/]+\.md$`, `^(specs\|ops)/…/(reviews\|checklists)/…\.md$`). But on `origin/claude/op-hygiene-operator-id`, 0e8dd5b is only 011's spec approval, and that branch is now at plan round 1 (fc230bc). The rule is not implemented and not on main. So T005, T030, T037 and T045 ("check-hygiene clean") cannot pass as written, and SC-005 ("the hygiene gate stays green") is not met today. Constitution VII requires the hygiene gate to pass on every commit that lands, so this feature can land only after 011's rule is on main. The plan's Risks line says there is no overlap and records no such dependency. The records must not be reworded (operator decision, triage 011). | Record the dependency in plan.md Risks and in tasks.md: 008 does not land before 011's path rule is on main and this branch carries it. Until then, read each "clean" check as "no finding outside the five listed record files", which the tasks.md:33 rule ("a finding in a file the phase touched blocks the commit") already implies. Spell this out in T005, T030, T037 and T045, and record the five findings in each phase's evidence instead of reporting the check as clean (constitution VIII: a check that did not pass is not reported as a pass). This is not a constitution conflict in the artifacts. It becomes one only if the branch were merged with the gate red, and merge order is the operator's decision. |
| A1 | Ambiguity | MEDIUM | T039 (tasks.md:513-515); spec.md US3 scenarios 1 and 6 (L111-116, L127-129); T042 (tasks.md:543-544); scripts/contract/drift.mjs:78-80; scripts/contract/drift.test.mjs:266-281 | T039 keeps the exact stdout of the existing exit-1 test at `drift.test.mjs:266-281` "unless the stable line's place or wording changes". The spec and T042 require the stable-release line to name both the stable tag and the pinned rc tag. Today's line (`Stable release: \`service-v0.1.0\` is not a release candidate, and the pin is. Re-pin to it …`) does not name the pinned tag. So the wording has to change, and the expectation at :277 has to change with it. If the red commit leaves it alone, the green commit has to edit an existing test assertion after the red commit, which goes against red-first. The tasks author's point 3 stands. | Make T039 unconditional: fix the new wording of the stable line (naming the stable tag and the pinned rc tag) in T039 and T042, and change the :277 expectation in the Phase 5 red commit. |
| I1 | Inconsistency | MEDIUM | T040 (tasks.md:526-528); contracts/drift-exit-codes.md:90-97, L112; .github/workflows/contract-drift.yml:5-7, L49-53; README.md:444; spec.md FR-008 | Exit 3 is red in the workflow (the `*)` arm runs `exit "$code"`), in contracts/drift-exit-codes.md (row 3: red) and in the README's range "Exit 1 to 5 turn the run red". T040 and the contract still require the workflow header comment's red exits to be exactly {1, 2, 4, 5}. That leaves 3 out, and the table test that is meant to keep the sources consistent (FR-008) would enforce the difference. The header's list is narrower than what the step does (pre-existing; this feature carries it forward). | Either have the header name every red exit (1 to 5, with 3 as "the check itself failed") and change T040's assertion to {1, 2, 3, 4, 5} for the header, keeping the arms at {1, 2, 4, 5}; or state in contracts/drift-exit-codes.md why the header deliberately omits 3. |
| L1 | Coverage | LOW | T010 (tasks.md:154-159); T023 (tasks.md:303-308); plan.md Phase 2 Touches (L138-143); scripts/contract/cli.test.mjs:11; scripts/contract/check.test.mjs:15 | Two existing imports are not named by the plan: `cli.test.mjs:11` imports `releaseOrder` from `./remote.mjs`, and `check.test.mjs:15` imports `compareLaneWeights` and `extractLaneWeights` from `./verify-remote.mjs` (tasks author point 2: confirmed). The tasks handle both, but they leave "move the import" open as an alternative. Moving it edits a test file in an implementation commit, and `cli.test.mjs` is not in Phase 2's Touches. | Prefer the re-export option in both tasks (remote.mjs re-exports common's `releaseOrder`; verify-remote.mjs re-exports the lane-weight functions). That keeps every edit inside the plan's Touches and keeps test files out of green commits. |
| L2 | Underspecification | LOW | tasks.md:23-28; tooling/speckit/bin/story-test.sh:39 | The guidance in tasks.md:23-28 covers load errors from imports: use a namespace import, and never import `lane-weights.mjs` in a red commit. Both are correct (tasks author point 1). But `story-test.sh` classifies a whole file as unusable (exit 2) when its output contains `SyntaxError` or `ERR_MODULE_NOT_FOUND` anywhere. That includes a red assertion that prints a child's output containing either string, or a `JSON.parse` of non-JSON output. | Add to tasks.md:23-28: red tests do not `JSON.parse` command output without a guard, and they do not echo child output that can contain these strings into assertion messages. Check `red-phase.log` for "unusable" before amending. |
| L3 | Underspecification | LOW | data-model.md:11, L28; spec.md FR-009; scripts/contract/remote.mjs:23; T010 (tasks.md:150-152) | The release regex being moved to `common.mjs` limits each numeric component to 1–4 digits (`\d{1,4}`). The data model and FR-009 state `service-v<major>.<minor>.<patch>[-rc.<n>]` with no width limit, so C8 would reject, for example, `service-v10000.0.0`, and no artifact says so. | Either state the 1–4 digit limit in data-model.md `Pin record.tag` and add a row to T007's table, or note it as an accepted bound. |
| L4 | Underspecification | LOW | T023 (tasks.md:300-308); plan.md:94, L106-107; scripts/contract/verify-remote.mjs:7, L10, L29-32 | `compareLaneWeights` and `extractLaneWeights` read `PRODUCER_LANE_WEIGHTS`, which lives in `check.mjs`. The tasks do not say whether `lane-weights.mjs` imports it from `check.mjs` (which brings in check.mjs's npm graph) or takes it as a parameter. Both stay network-free, so FR-010 holds either way. | Name the choice in T023. |

### Tasks author's points

1. **Red tests must fail on an assertion (exit 2 is unusable)**: correct. The namespace-import rule in tasks.md:26-28 is
   sound, and `drift`, `parseUpdateArgs`, `runUpdate`, `fetchRef` and `provenanceDecision` all exist today, so the named
   imports the red tests need are safe. The broader catch is in L2. The larger problem is U1: for Phases 2 and 4 the
   red files do not run at all in `red.sh`'s worktree.
2. **Two imports the plan does not name**: confirmed (`cli.test.mjs:11`, `check.test.mjs:15`); see L1.
3. **`drift.test.mjs:266-281` may need changing in Phase 5**: it does; see A1.
4. **T028 is a real networked re-pin, and the coreSha plant only works after it**: correct and correctly ordered.
   T027 may be edited from T022 on, but its gate proof is verified only in T030, after T028. Between T025 and T028,
   `pnpm contract:check` and the check tests that copy the real PIN.json fail, as tasks.md:584-587 states. The existing
   verify-remote spawn tests in `cli.test.mjs` (:93-102, :182-191, :194-202) copy the real PIN.json and stay green in
   Phase 4 only because T028 has added `coreSha`. If T028 cannot reach the network, Phases 3 to 5 stop: this is the
   plan's accepted risk (plan.md:259-262, L278). It is not a finding.
5. **Additions beyond the plan's lists**: T002's positive control (US1 scenario 4), T007's export assertions and extra
   invalid rows, T020's malformed variants, T037's optional real verify-remote run, T039's "main pins never exit 5",
   and the per-phase `evidence.md` files. Each traces to the spec, the research or the constitution (VIII evidence),
   and none widens scope. The only addition outside a plan Touches list is the optional test-file edit in L1.
6. **Hygiene: five findings in markdown flow records**: confirmed as five `private-repo-ref` findings, all on paths
   that 011's FR-002 rule allows. That rule is approved only at spec level (0e8dd5b) and is not yet implemented, so
   the gate is red on this branch today; see H1. The records are not to be reworded, and H1 does not ask for that.

### Do story-test.sh and red.sh run this feature's tests?

`story-test.sh` selects `git ls-files -- '*.test.mjs'`, which includes all 14 tracked `scripts/contract/*.test.mjs`
(40 files in total). In the main checkout, with `node_modules` present, all of them run. `red.sh` and `tdd-check.sh`,
however, run the tests through `story_run_tests_at` in a fresh worktree, where the `missing-deps.mjs` probe skips
every contract test file that reaches `check.mjs`, `generate.mjs` or `validate.mjs`. Probe output on a tracked-files
export without `node_modules`: RUNS `bulk.test.mjs`, `drift.test.mjs`; SKIPPED `bundle`, `changes-json`, `check`,
`cli`, `drift-bulk`, `drift-fixtures`, `fixtures-json`, `ops`, `overlays`, `registry`, `routes-json`, `update`. The
new `remote.test.mjs` (imports `remote.mjs` → `common.mjs` only) and `contract-drift-workflow.test.mjs` (no npm
import) would run. CI's `contract` gate (`pnpm test:contract`, after `pnpm install`) runs all of them, so green
evidence in CI is unaffected. Only the red evidence and tdd-check are (U1).

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 fetchRef-cleans-up | Yes | T002, T003, T004, T005 | four steps plus the removal-failure case |
| FR-002 shape-and-exit-mapping-kept | Yes | T004, T005 | existing tests (FR-012) |
| FR-003 pin-carries-coreSha | Yes | T016, T020, T025, T028 | current PIN.json via the real re-pin T028 |
| FR-004 update-records-and-compares | Yes | T016, T017, T018, T023, T024, T026 | from-repo stays offline (Q1 (a)) |
| FR-005 verify-remote-shape-ancestry-weights | Yes | T032, T035 | red evidence not recordable (U1) |
| FR-006 core-HEAD-information | Yes | T032, T034, T035 | |
| FR-007 drift-exit-5 | Yes | T039, T040, T042, T043 | stable-line wording (A1) |
| FR-008 exit-table-consistent | Yes | T040, T042, T043, T044 | header red set (I1) |
| FR-009 C8-tag-and-coreSha | Yes | T007, T011, T020, T025 | Phase 2 red not recordable (U1) |
| FR-010 one-release-pattern-source | Yes | T007, T008, T010 | |
| FR-011 two-plants | Yes | T012, T027, T014, T030 | coreSha plant after T028 |
| FR-012 test-first-local-stubs | Yes | T003, T009, T022, T033, T041 | recordability (U1) |
| FR-013 docs | Yes | T013, T029, T036, T044 | |
| SC-001 zero-leftover-dirs | Yes | T002, T005 | |
| SC-002 verify-remote-stable-result | Yes | T032 (a), T035 | |
| SC-003 exit-5-every-run | Yes | T039, T040, T045 | |
| SC-004 C8-table-and-current-pin | Yes | T007, T020, T014, T030 | |
| SC-005 gates-green-no-network | Yes | T014, T030, T045 | hygiene red until 011 (H1) |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Pin record.tag` | data-model.md:11 | T011 (cites), T007 (test, cites) | consistent; width bound unstated (L3) |
| `Pin record.coreSha` | data-model.md:13 | T025, T026, T028 (cite); T017, T020, T032, T035 (cite) | 40 lowercase hex `/^[0-9a-f]{40}$/` in T025 matches; ancestry rule matches "Core-main ancestry outcome" |
| `Pin record.retrievedAt` | data-model.md:9 | T028 (cites) | changes on re-pin only; consistent |
| `Drift outcome.Exit` / `Precedence` | data-model.md:33-40 | T042, T039 (cite) | 0–5 and 1–4 over 5 consistent |
| Core-main ancestry outcome | data-model.md:16-24 | T024, T026, T035 (cite) | exit and message per cell consistent |

No unresolved field citations; no task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:** none in the artifacts. H1 records the hygiene gate (VII) red on this branch until
feature 011's path rule lands; landing order is the operator's decision. U1 concerns how VIII's red evidence is
recorded, not a principle the artifacts contradict.

**Unmapped Tasks:** none. T001, T006, T015, T031 and T038 (`base.sh`) and the commit/verify tasks are flow tasks
of their phase.

**Metrics:**

- Total Requirements: 18 (13 FR, 5 SC)
- Total Tasks: 45
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue. Two HIGH findings should be decided before implementation reaches the affected phases:
  - U1 blocks the red step of Phases 2 and 4 (and leaves Phase 3's red evidence partial). Phase 1 can start, because
    `remote.test.mjs` runs in the story worktree. Before Phase 2, the operator chooses option (a), (b) or (c) of U1.
    (b) means re-running `/speckit-plan` and `/speckit-tasks` for the affected phases. (a) is a tooling change in its
    own triage.
  - H1 does not block implementation, but it blocks landing until feature 011's rule is on main. Edit plan.md Risks
    and T005/T030/T037/T045 to record the dependency and how the five known findings are reported.
- MEDIUM: edit T039/T042 by hand to fix the stable-line wording and the :277 change (A1), and T040 together with
  contracts/drift-exit-codes.md for the header's red set (I1).
- LOW: L1–L4 can be folded into the same tasks.md edit.
- After any edit to spec, plan, design or tasks, re-run `/speckit-squad-analyze`: this report's `input_digest` goes
  stale.
