# Spec check 2: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | answered | Operator (2026-12-31), option (b). spec.md FR-008: the `[NEEDS CLARIFICATION]` is replaced by the rule: the cargo suite's scope is every workspace member except those only an opt-in leg runs (`studio-desktop`), whatever `default-members` says; `default-members` governs only a plain `cargo test`; `studio-stub` and `studio-workspace-check` are in the scope. US4 intro and scenarios 1-3 and 5 (no longer conditioned on `default-members`; scenario 2 now pins 016's `default-members` with a `studio-stub` change judged by the run); SC-003 (the one intended change on `main`: the cargo suite no longer tests `studio-desktop`); Context (016 phase 1's `default-members`, crate renamed `studio-workspace-check` per the hosts lane); checklists/requirements.md note 3 |
| SPEC-2-02 | fixed | spec.md US1 scenario 3 (a type error replaced by an import of a relative module that does not exist); new US1 scenario 9 (a type error in `apps/desktop/test/**` outside the unresolved set is 1) |
| SPEC-2-03 | fixed | spec.md FR-008 (a member's inputs include files outside its directory that its tests read; `apps/desktop/ipc-fixtures/**` is an input of `studio-desktop`), FR-007 (`apps/desktop/ipc-fixtures/**` also selects `cargo`, which is 2 naming the `studio-desktop` leg unless it ran), new US4 scenario 4 (replaces the old "no `default-members` runs `studio-desktop`" scenario, which option (b) removes), Edge Cases |
| SPEC-2-04 | fixed | spec.md new FR-020 (a file only the `e2e-faults` leg compiles: cargo suite 2 naming the file and the leg unless that leg ran, even when `studio-desktop` gave 0; recognition defined by the plan, independent of the opt-in record, pinned by fixtures), new US4 scenario 9 (old 9 is now 10), Edge Cases |
| SPEC-2-05 | fixed | spec.md FR-002 (adds "a report that could not be parsed" and "a tool exit code other than 0 or 1") |
| SPEC-2-06 | fixed | spec.md FR-019 (a path selecting the suite through FR-007 counts as owned: 2 when the package is absent, subject to FR-012) |

Hosts-lane facts: 016's crate is named `studio-workspace-check` (Context, FR-008, US4). The spec never named 016 as a
prerequisite of 017, so nothing changed for that fact.

Open question for the operator (raised by applying SPEC-2-01, not answered here): option (b) holds "whatever
`default-members` says", so on `main` (no `default-members`, no `apps/desktop` package) the cargo suite already stops
testing `studio-desktop`. A range that changes the crate before 016 phase 3 is then 2 without the `studio-desktop`
leg, and with it the leg is 2 too (`build:minimal` has no package to run, FR-009), so such a change has no path to a
usable result until 016 phase 3 adds the package. SC-003 states the change; confirm it is intended, or name the rule
for a `studio-desktop` that does not need the frontend yet.

## Operator answer to the open question (SPEC-2-01b)

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01b | answered | Operator (2026-12-31), option (c), gate `spec-2-01b` in approvals.md. spec.md FR-008 (scope exclusion follows a fact about the member in the worktree the suite runs in, not a fixed name: `studio-desktop` is leg-only when its manifest declares a `tauri` dependency or `apps/desktop/package.json` exists, otherwise in the scope with no opt-in; detection left to the plan, fixtures pin both conditions and neither), FR-007 (cargo is 2 for `apps/desktop/ipc-fixtures/**` only while the crate is leg-only), FR-009 (the leg is the only run of the crate while leg-only; no opt-in needed before), US4 title, intro, Independent Test and scenarios (new 1-2 for in-scope and leg-only crates; 3 default-members; 4-6 conditioned on leg-only; old 6-10 now 7-11), Edge Cases (ipc-fixtures, per-worktree judgement, opt-in before leg-only), Key Entities ("Leg-only member"), SC-003 (no intended change on `main`: the cargo suite still tests `studio-desktop` there); checklists/requirements.md notes 3 and 6 |

The open question above is closed by this answer.

Open question for the operator (raised by applying SPEC-2-01b, not answered here): the spec judges "leg-only" in
each worktree the suite runs in, the literal reading of "a fact about the crate". In a phase that makes the crate
leg-only (016 phase 3), `tdd-check`'s final-tests-on-base run then tests `studio-desktop` in the default cargo
suite on a base without `tauri`, where the overlaid Tauri tests do not compile (2 unless 014 FR-016 counts them;
FR-012 covers only the `desktop` and `dashboard-web` suites). Confirm the per-worktree reading, or name the tree
whose fact decides (for example HEAD's, for every run of the phase).

## Operator answer to the open question (SPEC-2-01c)

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01c | answered | Operator (2026-12-31), option (b), gate `spec-2-01c` in approvals.md. spec.md FR-008 (in a flow run the phase HEAD's tree decides leg-only for every run of the phase: red commits, base, scaffold, HEAD, so scope and legs are the same across the phase; the phase HEAD is `tdd-check`'s HEAD and, for `red.sh`, the red commit it records, as for suite selection; a hand run judges its own tree; fixtures pin the HEAD-decides case), FR-009 (where the crate is leg-only at the phase HEAD but not in the worktree's own tree, the `studio-desktop` leg skips `build:minimal` and the webkit2gtk check, logs it, and runs cargo for the crate alone; base compile errors go through 014 FR-016, and the plan confirms FR-016 covers errors from the `tauri` dependency missing on base, or states that it does not), US4 intro, Independent Test, scenarios 1-2 (hand run or a phase whose HEAD is the same) and new 12-14, Edge Cases (the per-worktree judgement rewritten; opt-in before leg-only "at its HEAD"; hand run), Key Entities ("Leg-only member"); checklists/requirements.md notes 3 and 7 |

The open question raised by SPEC-2-01b is closed by this answer.

Open questions for the operator (raised by applying SPEC-2-01c, not answered here; neither case arises in 016's
planned phases at its pin):

1. The reverse case: a phase whose HEAD is not leg-only but some worktree is (a phase that removes the `tauri`
   dependency and `apps/desktop/package.json`). By the rule, the cargo suite then builds the Tauri crate of that
   worktree with no `build:minimal`, which is 2 (on base, unless 014 FR-016 accepts it). Confirm, or name a rule.
2. The `e2e-faults` leg in a worktree where the crate is leg-only at the phase HEAD but not by its own tree (a phase
   that makes the crate leg-only and opts in to `e2e-faults`). The answer names only the `studio-desktop` leg's
   skip of `build:minimal` and the webkit2gtk check; say whether the `e2e-faults` leg skips them too (it still needs
   `xvfb-run`), or keeps them and is 2 there.

## Operator answers to the open questions (SPEC-2-01d, SPEC-2-01e)

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01d | answered | Operator (2026-12-31), option (a), gate `spec-2-01d` in approvals.md (recorded at `cb043d80`). spec.md FR-008 (the reverse case, a phase whose HEAD is not leg-only while some worktree is, fails closed: the cargo suite builds the crate there with no `build:minimal`, a build failure is 2, on base unless 014 FR-016 accepts it; documented in `story-test.sh`'s header and `docs/development-workflow.md`, which say such a phase needs its own operator decision or `tdd-exempt.md`), new User Story 4 scenario 15, Independent Test, Edge Cases; checklists/requirements.md note 8 |
| SPEC-2-01e | answered | Operator (2026-12-31), option (a), gate `spec-2-01e` in approvals.md (recorded at `041daffe`). spec.md FR-009 `e2e-faults` bullet (in a worktree not leg-only by its own tree, in a phase whose HEAD is leg-only, the leg skips `build:minimal` and the webkit2gtk check, logs it, still requires `xvfb-run`; base compile errors through 014 FR-016), new User Story 4 scenario 16, Edge Cases; checklists/requirements.md note 8 |

Both open questions raised by SPEC-2-01c are closed by these answers.

## Hosts-lane requirements and re-pin

| ID | Resolution | Where |
|----|------------|-------|
| PIN-016 | fixed | spec.md Context: 016 pinned at `ddae5e08` (`claude/w2-design-hosts-016`); crate named `studio-workspace-check` at the pin; its R1 and Notes still say "default-members scope", superseded by FR-008 (operator answer to SPEC-2-01); T031's items (vitest suite for `apps/desktop/**` running every `apps/desktop/test/**/*.test.ts`, `studio-desktop` leg with `build:minimal` first and webkit2gtk present, `e2e-faults` leg under `xvfb-run`, the opt-in stated in `story-test.sh`'s header and `docs/development-workflow.md`) are met by FR-002, FR-009, FR-010, with no change needed |
| PIN-017 | fixed | spec.md Context: 017 pinned at `9ce6ee97` (`claude/w2-design-hosts-017`); 016 and 017 call this work "op 034 (#225)"; 017 no longer depends on 016 (its decision G3); T001's four named requirements listed with the FR that meets each |
| 017-T001-1 | fixed | spec.md FR-004 (no 2 when no `apps/dashboard/web/test/integration/**/*.test.ts` exists, with or without `vitest.integration.config.ts`, with or without the package; judged per worktree after overlay), User Story 3 scenario 3 (every run T001 (c2) lists) and new scenario 6 (`apps/dashboard/web` absent), Independent Test. Already stated in substance before; now explicit |
| 017-T001-2 | fixed | spec.md FR-004 (zero integration tests collected for want of a file is not 2, adds no problem entry, is no unusable signal for FR-012). An integration test file that collects zero tests stays 2 (FR-002; new User Story 3 scenario 7); see the open question below |
| 017-T001-3 | fixed | spec.md FR-007 (`apps/dashboard/fixtures/*.json` has an owner selecting `cargo` and `dashboard-web`; never unowned or `uncovered`; tests pin a `*.json` there). Already stated as `apps/dashboard/fixtures/**`; now explicit |
| 017-T001-4 | fixed | spec.md FR-006 (`test_pathspec` matches `apps/dashboard/web/test/integration/launcher.ts`; tests pin the match). Already implied by `apps/dashboard/web/test/**`; now explicit |
| 017-T001-a | fixed | spec.md FR-011 (a relative import of a file the scaffold adds, such as a JSON fixture, counts as FR-018's missing module; T001 (a) says "modules or files") |

Open question for the operator (raised by applying 017 T001's requirement 2, not answered here): the spec reads
"zero integration tests collected is allowed" as T001 (c2) scopes it, the case where no integration test file
exists. Where an integration test file exists and the leg collects zero tests from it (for example every test
skipped), the spec keeps FR-002's rule: 2 with a `no tests ran` problem entry (constitution VIII). Confirm, or
say that zero collected is never 2 for the integration leg.


## Operator answer to the open question (SPEC-2-01f)

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01f | answered | Operator (2026-12-31), option (a), gate `spec-2-01f` in approvals.md. spec.md FR-004 (last sentence: when an integration test file exists and the leg collects zero tests, the leg is 2 as FR-002 maps zero tests; only the absence of every integration test file makes zero a non-2 outcome) and User Story 3 scenario 7 (2 with a `no tests ran` problem entry). Recorded in the squad round 1 fix pass for spec check 3 note SPEC-3-03; plan.md D4 applies it |

The open question raised by applying 017 T001's requirement 2 is closed by this answer.
