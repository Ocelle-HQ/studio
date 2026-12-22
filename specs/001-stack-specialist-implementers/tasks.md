# Tasks: Stack-specialist implementers, path routing and the effectiveness scorecard

**Input**: Design documents from `specs/001-stack-specialist-implementers/`
**Prerequisites**: plan.md (Phasing, decided forks F-1a, F-2a and squad rounds 1-3), spec.md (US1-US9, FR-001..FR-032),
research.md (R1-R13), data-model.md, contracts/, quickstart.md

**Tests**: required. Every phase except 6 and 9 is test-first: the phase's test tasks come first and are committed red
(proven by `red.sh`) before any implementation task of the phase. A red commit holds test files only: `package.json`
`test:scripts` edits are the first implementation task of each phase (analysis I1). A test of a module or script the
phase creates loads it inside the test through a guarded import (`await import(url).catch(() => null)` followed by an assert that
it loaded) or by spawning the CLI, so its absence is a failing assertion, never an uncaught `ERR_MODULE_NOT_FOUND`
that `story-test.sh` classes as unusable (analysis U1, I1). Phase 6 is docs-only and phase 9 is an operator round;
both record `reviews/phase-N/tdd-exempt.md` with kind `docs-only`.

**Routing**: every path below is under `tooling/`, `.claude/`, `.specify/`, `docs/` or `package.json`, so the router
sends phases 1-8 to `implementer-ivan` (`unmatched`). Phase 9 is not routed (F-1a). Fixture paths in test tasks are
described in words, never as backticked or slash tokens, so they do not become phase paths under FR-003 (analysis I2).

**Field rules**: tasks cite `data-model.md` entities by name; the constrained fields listed there are part of each task.

**Scope**: only `rust-randy` lands in this mission (F-2a). US5 s3 and s4 (`lit-lilly`, `svelte-sven`) and the
specialist half of US1 s2 that needs those profiles lands later, each in its own change with its routing
entry (FR-002); its test here uses a fixture configuration, never the real one.

**Scorecard files**: this mission's branch never creates `docs/governance/profile-scorecard.md` or
`docs/governance/remote-signals.json`; both first appear on the first scorecard gate's own branch, after this mission
(FR-030, analysis I1, operator option a). Phases 7 and 8 test the scorecard on fixtures only and never run `generate`,
`check` or `refresh` against the repository.

**Re-rendering**: a phase that edits an extension command bumps that extension's `extension.yml` version and runs
`tooling/speckit/install.sh`, which rewrites `.specify/extensions/<ext>/**` and `.claude/skills/speckit-<ext>-*/SKILL.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task of the same phase)
- **[Story]**: the user story the task serves (US1-US9); Foundation tasks carry none

---

## Phase 1: Foundation

**Purpose**: shared phase-path parsing, root files and the routing configuration file. No routing behaviour changes.
**Prerequisite**: none.

### Tests (red first)

- [X] T001 [P] Write `tooling/speckit/test/phase-paths.test.mjs`, loading `lib/phase-paths.mjs` with a guarded `await import(url).catch(() => null)` and an assert inside each test: `## Phase N:` parsing of `tasks.md`; the FR-003 extraction rules (backticked tokens, unbackticked slash words only under a top-level root, root files from `root-files.json`); normalisation; refusal of any token with a `..` segment (US1 s11); `!` exclusion patterns in the glob matcher; `root-files.json` validity (unreadable, not an array of plain file names) per `contracts/routing-config.md`

### Implementation

- [X] T002 Add `tooling/speckit/test/phase-paths.test.mjs` to the `test:scripts` list in `package.json`
- [X] T003 [P] Create `tooling/speckit/governance/routing.json` per `contracts/routing-config.md` and data-model "Routing configuration" (`default`, `implementers`, `specialists`): `default` is `implementer-ivan`, `implementers` is exactly `["implementer-ivan"]`, `specialists` is empty
- [X] T004 [P] Create `tooling/speckit/governance/root-files.json` with the repository's root files (research R1; data-model "Root files" `root_files`, including its five required names)
- [X] T005 Create `tooling/speckit/bin/lib/phase-paths.mjs`: phase parser, path extraction and normalisation (FR-003), `..` refusal, glob matcher with `!` exclusions, root-files loader (the only reader of data-model "Root files"); T001 turns green

**Checkpoint**: `phase-paths.test.mjs` green; `route-implementer.mjs` output unchanged.

---

## Phase 2: US1 + US2 routing by script (P1, MVP)

**Goal**: the router picks the implementer from phase paths, refuses non-implementer profiles and bad configs, and
pins its choice in `reviews/phase-N/route.json`, committed alone by `route.sh`; the `studio-story` workflow routes too.
**Prerequisite**: phase 1. **Independent test**: the phase 2 suites (see the checkpoint).

### Tests (red first)

- [X] T006 [US1] Rewrite `tooling/speckit/test/route-implementer.test.mjs` for the routing rules on fixture configs and fixture features (fixture paths built in the test, not written in this file's prose): one specialist's paths (US1 s1, s2), two specialists (s3), specialist plus unowned path (s4), unowned only (s5), unknown phase or no feature (s6), a specialist without a routing entry (s7), prose slash words (s10), `..` tokens (s11)
- [X] T007 [US2] Add refusal cases to `tooling/speckit/test/route-implementer.test.mjs`: `reviewer-renata` as default (US2 s1), a stack entry outside the implementer set (s2), a missing agent file (s3, regression), each validity rule of `contracts/routing-config.md` and of `root-files.json` (s4), a path matching two specialists (s5), unsafe tokens, a `route.json` naming `reviewer-renata`
- [X] T008 [US1] Add record-mode cases to `tooling/speckit/test/route-implementer.test.mjs`: `--record` writes `route.json` per `contracts/route-cli.md` with every field of data-model "Routing record" (`phase`, `profile`, `rule`, sorted `paths`, `profile_section`) (US1 s8); an existing record wins and disagreement is refused in either mode (s9); `profile_section` is the sha256 of a fixture profile's stack section and `null` without one, in the printed line and the record (s13); `--record` refuses when the agent file differs from HEAD
- [X] T009 [US1] Add `route.sh` cases to `tooling/speckit/test/route-implementer.test.mjs`: commits `reviews/phase-N/route.json` alone and signed off; commits nothing when the record exists or the router refuses
- [X] T010 [P] [US1] Write `tooling/speckit/test/studio-story-workflow.test.mjs`: a `route` step running `route.sh` after `base` and before `implement`; `implement` and `fix` pass `profile={{ steps.route.output.data.profile }}` (US1 s12)
- [X] T011 [P] [US1] Write `tooling/speckit/test/scope-check.test.mjs`: the implement and review roles cannot write `reviews/phase-N/route.json`; `route.json` is an anchor

### Implementation

- [X] T012 Add `studio-story-workflow.test.mjs` and `scope-check.test.mjs` to `test:scripts` in `package.json`
- [X] T013 [P] [US1] Create `tooling/speckit/bin/lib/profile-section.mjs`: the stack / General notes section of an agent file and its sha256 (R11, R13)
- [X] T014 [US1] Rewrite `tooling/speckit/bin/route-implementer.mjs` per `contracts/route-cli.md`: rules of FR-001..FR-011 using `lib/phase-paths.mjs` and `routing.json`, refusals (US2), `--record`, `route.json` pinning with the data-model "Routing record" fields `phase`, `profile`, `rule`, sorted `paths` and `profile_section`; T006-T008 turn green
- [X] T015 [US1] Create `tooling/speckit/extensions/story/scripts/route.sh`: runs `route-implementer.mjs --record` and commits `route.json` alone, signed off; T009 green
- [X] T016 [US1] Update `tooling/speckit/bin/scope-check.sh`: `route.json` anchor, denied to the implement and review roles; T011 green
- [X] T017 [US1] Add optional `profile=` to `tooling/speckit/extensions/story/commands/speckit.story.implement.md` and `speckit.story.fix.md`: refused unless equal to `route.json`'s `profile`, then follow `.claude/agents/<profile>.md` (D1)
- [X] T018 [US1] Add the `route` step to `tooling/speckit/workflows/studio-story/workflow.yml`, pass its profile to `implement` and `fix`, version 1.1.0; T010 green
- [X] T019 [US1] Bump `tooling/speckit/extensions/story/extension.yml` and run `tooling/speckit/install.sh`; commit the re-rendered `.specify/extensions/story/**`, `.specify/workflows/studio-story/workflow.yml`, `.specify/workflows/workflow-registry.json`, `.claude/skills/speckit-story-implement/SKILL.md`, `.claude/skills/speckit-story-fix/SKILL.md`

**Checkpoint**: the phase 2 suites pass (fixture-config routing, refusals, record mode, `route.sh`, workflow, scope); quickstart § 2 against the real config waits for phase 4 and § 3's lens part for phase 5; sync-check green.

---

## Phase 3: US3 shared contract (P1)

**Goal**: every implementer profile carries the same marked test-first contract, checked by sync-check check 10.
**Prerequisite**: phase 1. **Independent test**: quickstart § 6.

### Tests (red first)

- [ ] T020 [US3] Add cases to `tooling/speckit/test/sync-check.test.mjs`: identical contracts pass (US3 s1); a one-character drift fails naming the profile (s2); an identical amendment across all profiles passes (s3); a missing section, frontmatter or heading mismatch fails (s4); a specialist file without its routing entry and an entry without its file fail; `/ocelle-run` or `/ocelle-land` naming a profile not landed fails, landed implementer names are accepted in check 9 (s6)
- [ ] T021 [US3] Add the plant `tooling/speckit/test/fixtures/contract-drift/rust-randy.md` and its test case in `tooling/speckit/test/sync-check.test.mjs` (US3 s5)

### Implementation

- [ ] T022 [US3] Restructure `.claude/agents/implementer-ivan.md`: shared-contract markers around the test-first contract, a `General notes` section (R11)
- [ ] T023 [US3] Add check 10 (implementer profiles: markers, identical contract, frontmatter, file/routing-entry consistency) and implementer names in check 9 to `tooling/speckit/bin/sync-check.mjs`; T020-T021 green

**Checkpoint**: sync-check green on the repository, red on the plant.

---

## Phase 4: US5 rust-randy (P2)

**Goal**: `rust-randy` lands with its routing entry in the same change.
**Prerequisites**: phases 2, 3. **Independent test**: quickstart § 2 against the real config.

### Tests (red first)

- [ ] T024 [US5] Add real-config cases to `tooling/speckit/test/route-implementer.test.mjs`: a fixture phase naming only Rust host paths (the crates tree and the Tauri source tree) routes to `rust-randy` (US1 s1); `lit-lilly` and `svelte-sven` have no entry (US5 s5)

### Implementation

- [ ] T025 [US5] Create `.claude/agents/rust-randy.md`: Ivan's tools, inputs and outputs (US5 s1), the shared contract byte-for-byte, a stack section on cargo, clippy and the Tauri host (s2)
- [ ] T026 [US5] Add `rust-randy` to both `implementers` and `specialists` (with its path patterns) in `tooling/speckit/governance/routing.json` in the same phase, per data-model "Routing configuration" (FR-002, US5 s7); T024 green, sync-check check 10 green

**Checkpoint**: quickstart § 2 routes the Rust fixture to `rust-randy`.

---

## Phase 5: US4 stack lenses and areas (P2)

**Goal**: `review-plan.mjs phase N` computes stack lenses from tasks paths ∪ diff paths; `lit` and `svelte` become lenses
and areas; the review procedure always applies them.
**Prerequisites**: phases 1, 4. **Independent test**: quickstart § 5.

### Tests (red first)

- [ ] T027 [US4] Write `tooling/speckit/test/review-plan.test.mjs` for `phase N` on fixture features (fixture paths built in the test): Rust-only gets `rust-host` (US4 s1); mission-ui or mission-shell only gets `lit` or `svelte` (s2); mixed phase gets each stack lens (s3); mission-ui only with `lit-lilly` not configured still gets `lit` (s5); docs-only tasks with a diff touching the crates tree gets `rust-host` from the diff since `base.sha` (s6); cross-runtime-contract with area `lit` on a mission-ui phase (s7); a file in a new package outside the two suggests `frontend` (s8); areas frontend and lit on a mission-ui-only phase gets `lit` and not `frontend` (s9, D2); an approved area lens without `area_paths` kept, one whose paths match a changed file kept; area docs-hygiene with a phase touching only the crates tree, its `tasks.md` tick and a review record gets no `docs-hygiene` (s11, PLAN-FRESH-3-002)
- [ ] T028 [US4] Add config cases to `tooling/speckit/test/review-plan.test.mjs`: each new lens text contains `frontend`'s clauses; `stack_lenses` names exist in `area_paths`; the any-of required group is met by one of `frontend`, `lit`, `svelte`
- [ ] T029 [P] [US4] Write `tooling/speckit/test/verdict.test.mjs`: a review whose `reviewer` is an implementer profile is rejected (US4 s4, FR-014, regression)

### Implementation

- [ ] T030 Add `review-plan.test.mjs` and `verdict.test.mjs` to `test:scripts` in `package.json`
- [ ] T031 [US4] Update `tooling/speckit/governance/classes.json` per data-model "Governance additions" (`lenses.lit`, `lenses.svelte`, `area_paths`, `stack_lenses`, `required_areas`): lenses `lit` and `svelte` (frontend's text plus additions), `area_paths` for `lit`/`svelte`, the two `!` exclusions added to `frontend`'s existing patterns (all other patterns kept), `stack_lenses`, the any-of required group of cross-runtime-contract (R5)
- [ ] T032 [US4] Add `phase <N>` to `tooling/speckit/bin/review-plan.mjs` using `lib/phase-paths.mjs`: stack lenses from tasks ∪ diff paths, `specs/**` and `ops/**` dropped from the diff half, approved area lenses whose `area_paths` match no phase path dropped, class `review_lenses` kept, any-of areas; T027-T028 green
- [ ] T033 [US4] Update `tooling/speckit/extensions/story/commands/speckit.story.review.md`: always apply the lenses of `review-plan.mjs phase N`; a passed `lenses=` only adds (US4 s10, PLAN-FRESH-2-003)
- [ ] T034 [P] [US4] Name `lit` and `svelte` in the lens and area list of `tooling/speckit/extensions/squad/commands/speckit.squad.lens.md` and `.claude/agents/triage-tara.md`
- [ ] T035 [US4] Bump `tooling/speckit/extensions/story/extension.yml` and `tooling/speckit/extensions/squad/extension.yml`, run `tooling/speckit/install.sh`; commit the re-rendered `.specify/extensions/{story,squad}/**`, `.claude/skills/speckit-story-review/SKILL.md`, `.claude/skills/speckit-squad-lens/SKILL.md`

**Checkpoint**: quickstart § 5 passes; the hand-off text is verified by review (FR-015).

---

## Phase 6: US6 docs and flow skills (P2)

**Goal**: the docs and both flow skills describe routing, `route.json`, lenses and areas, naming only landed profiles.
**Prerequisites**: phases 2, 4, 5. Docs-only: record `reviews/phase-6/tdd-exempt.md` with kind `docs-only`.

- [ ] T036 [P] [US6] Update `docs/development-workflow.md`: profile table (US6 s1), routing in both flows incl. the engine's `route` step, `route.json`, lenses and areas incl. the class table and lens list; remove "#52 adds stack routing" (s2)
- [ ] T037 [P] [US6] Update `.claude/skills/ocelle-run/SKILL.md`: § 4.1 runs `$S/route.sh N` after `base.sh` before delegating, fix rounds from `route.json`; a phase the plan marks as an operator round (phase 9 here, F-1a) is applied by the orchestrator, not routed and not run through the `studio-story` engine, so it gets no `route.json` (analysis I4); § 4.2 "review phase N" passes no `lenses=`; names only landed profiles (US6 s2, s3)
- [ ] T038 [P] [US6] Update `.claude/skills/ocelle-land/SKILL.md`: rule 4 and step 5 take landing fixes of a recorded phase from `route.json`, never re-routed; their `reviewer-renata` rounds pass no `lenses=`; remove "today `implementer-ivan`" (US6 s2, s3)
- [ ] T039 [US6] Write `specs/001-stack-specialist-implementers/reviews/phase-6/tdd-exempt.md` (kind `docs-only`); run sync-check and the hygiene scan, both green

**Checkpoint**: sync-check and hygiene green.

---

## Phase 7: US7 measurement (P3)

**Goal**: landing records, the finding Category and Lens columns, the scorecard script and its gate branch.
**Prerequisites**: phases 2, 5, 6 (T056, T057 edit the skills phase 6 rewrites). **Independent test**: quickstart § 7 in a fixture repository.

### Tests (red first)

- [ ] T040 [P] [US7] Write `tooling/speckit/test/landing-record.test.mjs`: the two-phase fixture of SPEC-3-01 (phase N ends at and including phase N+1's base, US7 s15); landing bucket after `start.sha`; merges excluded; `squash` refuses a SHA not on `main` or with two parents, and a `<head>` that is malformed, not a commit, or fails `git merge-tree --write-tree <sha>^ <head>` (conflicts or another tree), recording neither; `main` advancing between the branch's last merge of `main` and the squash records both `squash` and `head` (PLAN-FRESH-3-001); `write` copies `followed_up` from the triage record into `landing.json` (US7 s11, FR-028); every field of data-model "Landing record" and "Landing start"
- [ ] T041 [P] [US7] Write `tooling/speckit/test/fold-history.test.mjs`: `reviews/landing/start.sha` kept and remapped by the fold
- [ ] T042 [P] [US7] Write `tooling/speckit/test/triage-status.test.mjs`: the triage `status.sh` accepts a record without `followed_up` and one with a valid `<feature-dir>/phase-<N>` list, and rejects a malformed value (FR-028, data-model "Triage record addition" `followed_up`) (analysis C1)
- [ ] T043 [P] [US7] Write `tooling/speckit/test/record-gate.test.mjs`: `--approvals docs/governance/scorecard-approvals.md` writes the header and row there (data-model "Scorecard gate record" columns) and commits only that file; another `docs/governance/<name>-approvals.md` matching research R9's pattern is accepted; a path not matching it, a `..` or a feature's `approvals.md` is refused; without the option the row goes to the current feature
- [ ] T044 [P] [US7] Add cases to `tooling/speckit/test/scope-check.test.mjs`: implement cannot write `reviews/landing.json`; role `squash` allows the current feature's `reviews/landing.json` and `approvals.md` only; role `scorecard` allows exactly `docs/governance/profile-scorecard.md`, `remote-signals.json` and `scorecard-approvals.md`
- [ ] T045 [US7] Write `tooling/speckit/test/profile-scorecard.test.mjs` on a squash-merged fixture history: US7 s1-s18 (per-profile counts, minimum sample, missing `route.json` unattributed, hand edit fails `check`, determinism, "not read" vs read-empty sources, untieable events, PR head mapping, followed-up phases, no gate reads it, landing record without squash, `tdd_check` rounds, rounds without `Lens`); `refresh` argv with a stub `gh` (`gh api` GET, `filter=all`), incl. a rerun on a landing record's `head` counted in the unattributed row; an unknown `Category` counted as "uncategorized" and listed with its finding ID (FR-017); a phase accepted without approval shown as accepted (Edge Cases); identical output whatever other refs exist locally (SC-004, FR-030); `measure` output with every field of data-model "Phase measurement" (`profile`, `window`, `rounds`, `commits`, `signals.*`, `revert_scope`, `red_first_failed` set by a `tdd_check` of `fail` or `unavailable`, `findings[]` with their lens or `unattributed`, each with its `unknown` or `unattributed` value)

### Implementation

- [ ] T046 Add `landing-record`, `fold-history`, `triage-status`, `record-gate` and `profile-scorecard` suites to `test:scripts` in `package.json`
- [ ] T047 [US7] Create `tooling/speckit/bin/landing-record.mjs` per `contracts/landing-record.md` and data-model "Landing record" and "Landing start" (`feature`, `pr`, `phases`, `landing`, `followed_up`, `squash`, `head`, `start.sha`): `start`, `write`, `squash <dir> <sha> <head>` with the merge-tree head check (FR-032); T040 green
- [ ] T048 [P] [US7] Update `tooling/speckit/bin/fold-history.sh` to keep and remap `reviews/landing/start.sha`; T041 green
- [ ] T049 [P] [US7] Add `--approvals docs/governance/<name>-approvals.md` to `tooling/speckit/bin/record-gate.sh` (PLAN-FRESH-2-002; data-model "Scorecard gate record": columns `At`, `Gate`, `Choice`, `Operator`, `HEAD`, `Note`, the `HEAD` of the commit before the row, header written when the file is new); T043 green
- [ ] T050 [US7] Update `tooling/speckit/bin/scope-check.sh`: `landing.json` denied to implement; roles `squash` and `scorecard`; T044 green
- [ ] T051 [US7] Add the optional `followed_up` field (a list of `<feature-dir>/phase-<N>`, data-model "Triage record addition") to `tooling/speckit/extensions/triage/commands/speckit.triage.assess.md` and its format check to `tooling/speckit/extensions/triage/scripts/status.sh` (FR-028); T042 green
- [ ] T052 [US7] Add the `Category` and `Lens` columns to the findings table of `tooling/speckit/extensions/story/commands/speckit.story.review.md` per data-model "Review round addition" (`Category`, `Lens`); the scorecard is not a review input
- [ ] T053 [US7] Add `finding_categories` and `scorecard` (`min_sample: 5`, `repository`) to `tooling/speckit/governance/classes.json` per data-model "Governance additions"
- [ ] T054 [US7] Create `tooling/speckit/bin/profile-scorecard.mjs` per `contracts/scorecard-cli.md`: `measure`, `generate`, `check`, `refresh` (FR-016..FR-030), reading data-model "Review round addition" (`Category`, `Lens`, `tdd_check`) and "Remote-signal snapshot" (`sources`)  and printing data-model "Phase measurement" (`profile` or `unattributed`, `window`, `rounds` or `accepted`, `commits`, `signals.*`, `revert_scope`, `red_first_failed`, `findings[]`); T045 green
- [ ] T055 [US7] Update `docs/development-workflow.md`: the landing record and `followed_up`, the `Category` and `Lens` columns, the `squash` and `scorecard` roles and the scorecard gate (FR-015, analysis G11)
- [ ] T056 [US7] Update `.claude/skills/ocelle-land/SKILL.md`: landing record start, write and squash steps (squash on a short branch from `origin/main`, gate row first, `squash <dir> <sha> <head>` with the PR's merged head, role `squash`); § 5 verifies with `git merge-tree --write-tree <sha>^ <head>`
- [ ] T057 [US7] Update `.claude/skills/ocelle-run/SKILL.md`: scorecard steps (operator gate, short branch from `origin/main` whose first commit is `record-gate.sh --approvals docs/governance/scorecard-approvals.md scorecard approve`, then refresh and generate, role `scorecard`; no row on the running feature's branch) and a short description of the landing record and its `squash` step (FR-015, analysis G4)
- [ ] T058 [US7] Bump `tooling/speckit/extensions/{triage,story}/extension.yml`, run `tooling/speckit/install.sh`; commit the re-rendered `.specify/extensions/{triage,story}/**`, `.claude/skills/speckit-triage-assess/SKILL.md`, `.claude/skills/speckit-story-review/SKILL.md`

**Checkpoint**: the phase 7 suites pass on fixtures; nothing under `docs/governance/` is created.

---

## Phase 8: US8 candidates and guard rails (P3)

**Goal**: amendment candidates and windows in the scorecard; tests that no gate runs or reads the scorecard.
**Prerequisite**: phase 7.

### Tests (red first)

- [ ] T059 [US8] Add candidate and window cases to `tooling/speckit/test/profile-scorecard.test.mjs`: one category in two `rust-randy` phases is a candidate (US8 s1); once each for two profiles is not (s2); windows by `route.json` `profile_section` via `lib/profile-section.mjs` (s5); `implementer-ivan` candidates (s6); phases before the latest amendment do not count (s7); an amendment landing on `main` between a feature's fork and its squash (s8); a hash that matches no window
- [ ] T060 [P] [US8] Write `tooling/speckit/test/guard-rails.test.mjs` (R12, US8 s4): plants of a workflow mention, `profile-scorecard.mjs check` appended to `hygiene`, a `cat docs/governance/remote-signals.json` line in a copy of `scope-check.sh` each fail; the real `scope-check.sh` with its `scorecard` role entry passes (PLAN-FRESH-2-001)

### Implementation

- [ ] T061 Add `guard-rails.test.mjs` to `test:scripts` in `package.json`
- [ ] T062 [US8] Add candidates and amendment windows to `tooling/speckit/bin/profile-scorecard.mjs`; T059-T060 green
- [ ] T063 [US8] Update `.claude/skills/ocelle-run/SKILL.md` "After a run" (FR-023, FR-025) and `tooling/speckit/extensions/story/commands/speckit.story.review.md` (FR-025)
- [ ] T064 [US8] Bump `tooling/speckit/extensions/story/extension.yml`, run `tooling/speckit/install.sh`; commit the re-rendered `.specify/extensions/story/**` and `.claude/skills/speckit-story-review/SKILL.md`
- [ ] T065 [US8] Add the amendment-candidate rule and its windows to the scorecard section of `docs/development-workflow.md` (FR-015, FR-023)

**Checkpoint**: guard rails green; sync-check green.

---

## Phase 9: US9 constitution VI amendment (P3, operator round)

**Goal**: principle VI allows screen-by-screen renames during the Ocelle migration; version 1.1.0.
**Prerequisite**: none; runs last. Not routed (no `route.json`; the scorecard lists it unattributed). The orchestrator
applies it (F-1a); `scope-check.sh` is not changed.

- [ ] T066 [US9] Orchestrator: draft principle VI wording that meets FR-031, show it to the operator, and record the operator round with the wording the operator approves then (no wording is fixed before phase 9; analysis A1, operator option a)
- [ ] T067 [US9] Orchestrator: apply the approved wording to `.specify/memory/constitution.md` in a commit of its own (principle VI and the version line only: 1.1.0 and Last Amended) (US9 s1-s3)
- [ ] T068 [US9] Orchestrator: write `specs/001-stack-specialist-implementers/reviews/phase-9/tdd-exempt.md` (kind `docs-only`)
- [ ] T069 [US9] `reviewer-renata` reviews the applied text against FR-031 and US9 s1-s3

---

## Dependencies & Execution Order

| Phase | Prerequisites | Routed to |
|---|---|---|
| 1 Foundation | none | `implementer-ivan` |
| 2 US1+US2 routing (MVP) | 1 | `implementer-ivan` |
| 3 US3 shared contract | 1 | `implementer-ivan` |
| 4 US5 rust-randy | 2, 3 | `implementer-ivan` |
| 5 US4 lenses and areas | 1, 4 | `implementer-ivan` |
| 6 US6 docs and skills | 2, 4, 5 | `implementer-ivan` |
| 7 US7 measurement | 2, 5, 6 | `implementer-ivan` |
| 8 US8 candidates, guard rails | 7 | `implementer-ivan` |
| 9 US9 constitution VI | none (runs last) | operator round |

Within a phase, test tasks come first and are committed red; implementation tasks follow in order. `[P]` tasks touch
different files. Phases 2 and 3 can run in either order after phase 1; the flow runs phases in number order.

## Implementation Strategy

MVP is phases 1-2: routing by script with refusals and the pinned record. Phases 3-6 add the contract, the first
specialist, the lenses and the docs; phases 7-8 add measurement; phase 9 is the operator's amendment.
