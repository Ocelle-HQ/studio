# Tasks: Mission-shell follow-ups

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/shell-surface.md](contracts/shell-surface.md), [quickstart.md](quickstart.md)

**Tests**: required (FR-013, constitution VIII). Class `feature`. Phases 1, 2 and 3 are test-first: each starts with a
tests-only red commit whose failure is the red evidence named in plan.md "Phases". Phase 4 adds tests for behaviour
that already exists and records `tdd-exempt.md` with kind `no-behaviour`, with one recorded mutation run per new
test. Every proof runs in the active `mission-shell` gate (`pnpm --filter @moes-media/mission-shell typecheck` and
`pnpm --filter @moes-media/mission-shell test:logic`), plus `pnpm lint` and `pnpm lint:styles`; nothing relies on the
dormant browser `unit` project.

**Organization**: the four phases of plan.md, in plan order; each phase is one implement → review unit. One prerequisite
task (T000, not a review phase) comes first: merging mission 014 (triage 014, branch `claude/tooling-story-test-suites`)
so the story tooling runs this feature's tests. There is no other setup, foundational or polish phase: the package, its
gates and its test projects already exist, and the cross-cutting checks (gates, hygiene, quickstart) are tasks inside
each phase.

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

- **[P]**: can run in parallel with the other [P] tasks of the same block (different files, no open prerequisite).
- **[USn]**: the user story of spec.md the task serves. Paths are relative to the repository root.
- Phase evidence that is not a script anchor (gate output at the red commit, the rename check, mutation runs of
  Phases 2 and 3) is written, redacted (`tooling/speckit/bin/redact-sandbox-paths.sh`), to
  `specs/009-mission-shell-follow-ups/reviews/phase-<N>/evidence.md`. Phase 4's mutation runs go in its
  `tdd-exempt.md`.
- Red evidence note: on this branch today `tooling/speckit/bin/story-test.sh` (the story `test_command`) runs only
  `*.test.mjs` and cargo, not the mission-shell gate. Operator decision (a) on analysis I1 (1627a2c) (plan.md
  Constitution Check row VIII, Risks "Story tooling dependency"): mission 014 adds the mission-shell `svelte-check` and
  vitest `test:logic` suites to `story-test.sh` and fixes its worktree setup, and lands first; in T000 the lane
  orchestrator merges main in before Phase 1 (never an implementer agent). From then on `red.sh` and the `red-commits`
  it records are the red evidence, and `tdd-check.sh` judges each phase.
  `evidence.md` is a supplementary record (the gate's own output, the rename checks, mutation runs). A red commit
  that `red.sh` does not record (`"recorded":false`) is not red: strengthen the tests, amend and rerun; if the
  tooling itself is at fault, stop and ask the operator.
- Issue references: code and test comments write `Studio #N`; edits under `kitty-specs/` write `studio#N` (plan
  Risks, "Issue references"). Run `node scripts/check-hygiene.mjs` before each commit that touches docs; until triage
  011 is on main and merged here it reports operator-id findings in this feature's flow records, and the flow keeps
  adding them (gate rows of `approvals.md`, `accepted_by` of an operator acceptance). Judge them by rule, not by a
  list (plan.md Constitution Check row VII): a finding is allowed only if it is `private-repo-ref` for the bare id,
  with no reference form (no `/` before or after it, no `.` plus a letter or digit after it), in a markdown flow
  record inside triage 011's path scope (`triage/NNN-*.md`; `*.md` at the top level of `specs/NNN-*/` or
  `ops/NNN-*/`; `*.md` under their `reviews/` or `checklists/`). Any other finding blocks.

## Prerequisite: story tooling (mission 014)

Not a review phase. Implementation does not start until this task is done (plan.md row VIII, Risks).

- [ ] T000 Run by the lane orchestrator itself, outside any delegated step; no implementer agent ever merges (operator
  decision (a) on analysis I1 (2bc88bb), 2026-12-21; plan.md row VIII and Risks "Merge of main before Phase 1"). This
  merge is the operator's recorded exception to the `ocelle-run` rule "never merge `main` during a run". Only after
  triage 014 (mission, branch `claude/tooling-story-test-suites`) is on main, and before `base.sh 1` (T001), merge it in
  with `git merge --signoff origin/main` (never a rebase), editing no artifact of this feature beyond resolving the
  merge. After the merge, run `tooling/speckit/bin/story-test.sh` at the merged commit (with the suite selection mission
  014's spec documents for the mission-shell package, if any) and check that its output shows the mission-shell
  `svelte-check` and vitest `test:logic` suites running and passing (exit 0), and that mission 014's spec documents a
  failing type test as exit 1. If mission 014 is not on main, or the merged `story-test.sh` does not run both suites,
  stop and ask the operator; do not start T001. Fold base from then on: every phase fold starts at or after
  `specs/009-mission-shell-follow-ups/reviews/phase-1/base.sha`, and the landing fold (`/ocelle-land` step 7) starts at
  that `base.sha` (or a later remap commit of a phase fold), never at the PR base, because
  `tooling/speckit/bin/fold-history.sh` refuses a range that holds a merge commit. `/ocelle-land` does not read plan.md
  or tasks.md, so the lane orchestrator also writes that landing-fold base (phase 1's `base.sha`, or a later remap
  commit, named by commit) in the PR body and the run summary (Implementation strategy, step 5). The `story-test.sh`
  output is recorded later in `specs/009-mission-shell-follow-ups/reviews/phase-1/evidence.md` (T005).
  Prerequisites: none (mission 014 landed on main).
  Modifies: no file by hand (merge commit of main only).

## Phase 1: Typed surface

**Goal**: three classes of silent run-time breakage become `svelte-check` failures: an explicit `ShellOptions`, an
exported `MountedShell`, typed intent command details with typed field reads, typed binding samples; and the
binding test's self-checking control is gone (US1; US5 scenario 1; FR-001, FR-002, FR-003, FR-004, FR-010).

**Independent test**: `pnpm --filter @moes-media/mission-shell typecheck` passes; a local rename of `query` in
`SkSearchDetail`, and separately of `filter` in `SkFilterChangeDetail`, each fails it in
`packages/mission-shell/src/controller/shell-controller.ts` as well as in the tests (quickstart step 1; run in T010,
after the typing, not at the red commit).

**Test-first**: yes. Red evidence (plan.md): `typecheck` fails on the `shell.MountedShell` import in `entry.test.ts`
and on the typed-detail tests in `intent-types.test.ts`. The exact-keys and mutual-equality checks of `ShellOptions`
are regression guards (green before the change), not red evidence; "declared, not derived by `Omit`" is verified by
review (research R2). Land this phase before the `sk-*` → `studio-*` rename (Studio #6), or rebase onto it.

**Touches**: `packages/mission-shell/src/ui/options.ts`, `packages/mission-shell/src/ui/mount.ts`,
`packages/mission-shell/src/shell.ts`, `packages/mission-shell/src/controller/shell-controller.ts` (`IntentCommands`
and typed field reads), `packages/mission-shell/test/shell/entry.test.ts`,
`packages/mission-shell/test/logic/intent-types.test.ts`, `packages/mission-shell/test/binding.test.ts`,
`packages/mission-shell/README.md` (`:34`).

### Tests (red) for Phase 1

- [ ] T001 Run `.specify/extensions/story/scripts/base.sh 1` before any change.
  Prerequisites: T000.
  Adds: `specs/009-mission-shell-follow-ups/reviews/phase-1/base.sha` (written by `base.sh`).
- [ ] T002 [P] [US1] In `packages/mission-shell/test/shell/entry.test.ts`: retarget the object-literal shape check
  (`:36-41`) to `expectTypeOf<shell.MountedShell>().toEqualTypeOf<{ setRoute…; setClient…; setCopy…; destroy… }>()`
  (the red import) and add `expectTypeOf<ReturnType<typeof shell.mountShell>>().toEqualTypeOf<shell.MountedShell>()`
  beside it (research R3; `data-model.md` `MountedShell.setRoute`, `MountedShell.setClient`, `MountedShell.setCopy`,
  `MountedShell.destroy`). Add the exact-keys guard
  `expectTypeOf<keyof shell.ShellOptions>().toEqualTypeOf<'client' | 'host' | 'mode' | 'route' | 'scheduler' | 'clock' | 'copy'>()`
  and the mutual equality with `Omit<ShellControllerOptions, 'afterRender'>` (research R2; `data-model.md`
  `ShellOptions.client`, `ShellOptions.host`, `ShellOptions.mode`, `ShellOptions.route`, `ShellOptions.scheduler`,
  `ShellOptions.clock`, `ShellOptions.copy`, and the `ShellOptions` invariant). Keep the runtime-keys check (`:12`)
  unchanged: a type export adds no runtime key.
  Prerequisites: T001.
  Modifies: `packages/mission-shell/test/shell/entry.test.ts`.
- [ ] T003 [P] [US1] Create `packages/mission-shell/test/logic/intent-types.test.ts`: for every `IntentCommands`
  method that consumes a detail, one positive call typed by the screen's exported detail type and one
  `@ts-expect-error` call with a wrong field name (pattern of `packages/mission-shell/test/port-coverage.test.ts`:
  every `@ts-expect-error` has a positive twin). At run time it only constructs and never calls, so it passes in the
  `logic` project (research R1).
  Prerequisites: T001.
  Adds: `packages/mission-shell/test/logic/intent-types.test.ts`.
- [ ] T004 [P] [US1] [US5] In `packages/mission-shell/test/binding.test.ts`: type the samples for `sk-search`,
  `sk-load-more` and `sk-filter-change` (`:118-120`) with `SkSearchDetail`, `SkLoadMoreDetail` and
  `SkFilterChangeDetail` (FR-004); remove the self-checking positive control that sets and removes `loadingmore`
  (`:86-90`) and leave a comment naming Studio #9–#14 as the place for a binding-exercising replacement (FR-010, US5
  scenario 1). This file is type-checked only; do not count it as run-time evidence (spec Edge Cases).
  Prerequisites: T001.
  Modifies: `packages/mission-shell/test/binding.test.ts`.
- [ ] T005 Commit T002–T004 alone, signed off: `test(009-mission-shell-follow-ups): phase 1 red — Typed surface`.
  Run `.specify/extensions/story/scripts/red.sh 1 phase` and check it prints `"red":true` and `"recorded":true` and
  that `red-phase.log` shows the mission-shell `svelte-check` failures (the red evidence). Also record in the phase
  evidence file the T000 `story-test.sh` check and the failing `pnpm --filter @moes-media/mission-shell typecheck`
  output at that commit (the `shell.MountedShell` import in `entry.test.ts`, the unused `@ts-expect-error`
  directives in `intent-types.test.ts`). Every new failure must be for the missing behaviour, not a typo.
  Prerequisites: T002, T003, T004.
  Adds: `specs/009-mission-shell-follow-ups/reviews/phase-1/red-commits` and `red-phase.log` (by `red.sh`),
  `specs/009-mission-shell-follow-ups/reviews/phase-1/evidence.md`.

### Implementation for Phase 1

- [ ] T006 [P] [US1] Declare `ShellOptions` explicitly in `packages/mission-shell/src/ui/options.ts` as an interface
  with exactly `client`, `host?`, `mode`, `route?`, `scheduler?`, `clock?`, `copy?`, with the same types as
  `ShellControllerOptions` minus `afterRender`, not derived by `Omit` (FR-001; research R2; `data-model.md`
  `ShellOptions.client`, `ShellOptions.host`, `ShellOptions.mode`, `ShellOptions.route`, `ShellOptions.scheduler`,
  `ShellOptions.clock`, `ShellOptions.copy`). Update the header comment.
  Prerequisites: T005.
  Modifies: `packages/mission-shell/src/ui/options.ts`.
- [ ] T007 [P] [US1] In `packages/mission-shell/src/ui/mount.ts`, remove the private `ShellExports` duplicate
  (`:19-23`) in favour of `Pick<MountedShell, 'setRoute' | 'setClient' | 'setCopy'>`; in
  `packages/mission-shell/src/shell.ts` add `export type { MountedShell } from './ui/mount'` (FR-002; research R3;
  `data-model.md` `MountedShell`).
  Prerequisites: T005.
  Modifies: `packages/mission-shell/src/ui/mount.ts`, `packages/mission-shell/src/shell.ts`.
- [ ] T008 [US1] In `packages/mission-shell/src/controller/shell-controller.ts`, type the `IntentCommands` methods
  (`:62-92`) with the screens' exported detail types (`SkSearchDetail`, `SkLoadMoreDetail`, `SkFilterChangeDetail`
  and every other detail a command consumes, through the imports `src/generated/elements.d.ts` already uses), and
  tie every field read in the command implementations (today `text(detail: unknown, name: string)` at `:142-145`,
  used at about `:617-643`) to the detail type, so a renamed field is a type error in this file (FR-003; research
  R1; the mechanism is the implementer's). Leave `packages/mission-shell/src/intents/table.ts` handlers and the
  run-time `IntentLookup` (`:149-153`) unchanged.
  Prerequisites: T005.
  Modifies: `packages/mission-shell/src/controller/shell-controller.ts`.
- [ ] T009 [P] [US1] Add `MountedShell` to the surface table of `packages/mission-shell/README.md` (`:34`) (FR-002,
  US1 scenario 2). Run `node scripts/check-hygiene.mjs`.
  Prerequisites: T005.
  Modifies: `packages/mission-shell/README.md`.
- [ ] T010 [US1] Verify and record: run `pnpm --filter @moes-media/mission-shell typecheck`,
  `pnpm --filter @moes-media/mission-shell test:logic`, `pnpm lint` and `pnpm lint:styles` (all green). Then run
  two rename probes, one at a time, undoing each before the next (quickstart step 1, SC-001): rename `query` in
  `SkSearchDetail` locally, run `typecheck`, and record that it fails in
  `packages/mission-shell/src/controller/shell-controller.ts` (a failure in test files alone does not count) as well
  as in `intent-types.test.ts` and `binding.test.ts`; then rename `filter` in `SkFilterChangeDetail`
  (`packages/mission-ui/src/elements/sk-filter-toggle-group/sk-filter-toggle-group.ts:12`) and record the same. Commit the phase,
  signed off: `feat(009-mission-shell-follow-ups): phase 1 — Typed surface`, with the ticked tasks.
  Prerequisites: T006, T007, T008, T009.
  Modifies: `specs/009-mission-shell-follow-ups/reviews/phase-1/evidence.md`,
  `specs/009-mission-shell-follow-ups/tasks.md`.

**Checkpoint**: US1 complete and the binding-test hygiene of US5 scenario 1 done; the shell surface is type-checked.

## Phase 2: Snapshot owns the degraded rules

**Goal**: the degraded chrome rule moves from the view into `chromeOf`, and the degraded banner body is latched per
episode (US2; FR-005, FR-006; operator answer S1 (a)).

**Independent test**: `pnpm --filter @moes-media/mission-shell test:logic` runs `chrome.test.ts` (8 rows, degraded
rows on a project-layout and a mission-layout destination) and `banner-latch.test.ts` (whole `connection.copy`
compared), both green; the mutations of quickstart step 2 each fail.

**Test-first**: yes. Red evidence (plan.md): `test:logic` fails on the chrome table rows for degraded conditions on
a project-layout and a mission-layout destination, on `controller.test.ts:328`, and on the latch scenarios today's
code gets wrong (whole `connection.copy`): navigation within an episode, and a switch between the two degraded
conditions with a data change. The `setClient` case and the recovery case (US2 scenario 4) pass before the change
(`buildSnapshot` picks the body from `dataLoaded(input)` on every build, `snapshot.ts:485`): they are regression
guards (green at red), not red evidence, proven by T020's mutations "episode kept open in `detach()`" and "episode
kept open when the condition leaves the degraded set".

**Touches**: `packages/mission-shell/src/controller/snapshot.ts`,
`packages/mission-shell/src/controller/shell-controller.ts` (episode state, transitions in attach/onChange/onState,
close in detach), `packages/mission-shell/src/ui/MissionShell.svelte`,
`packages/mission-shell/test/logic/chrome.test.ts`, `packages/mission-shell/test/logic/banner-latch.test.ts`,
`packages/mission-shell/test/logic/controller.test.ts` (`:328` `chrome.status` becomes `'ready'`,
`chrome.errorMessage` empty), `packages/mission-shell/README.md` (`:149-151` rewritten),
`kitty-specs/mission-shell-01M50D2J/contracts/connection-presentation.md` (`:25-28` rewritten).

### Tests (red) for Phase 2

- [ ] T011 Run `.specify/extensions/story/scripts/base.sh 2` before any change.
  Prerequisites: T010.
  Adds: `specs/009-mission-shell-follow-ups/reviews/phase-2/base.sha`.
- [ ] T012 [P] [US2] Create `packages/mission-shell/test/logic/chrome.test.ts`: table-driven over the 8 rows of spec
  US2 scenario 1, read through the controller snapshot (as `controller.test.ts:317-333` reads `snapshot.chrome`;
  `chromeOf` stays unexported), asserting `chrome.status` and `chrome.errorMessage` (`data-model.md`
  `ChromeSnapshot.status`, `ChromeSnapshot.errorMessage`). Run the degraded rows on one project-layout and one
  mission-layout destination each, so a rule placed in only one `case` fails a row (research R4). Include the
  "no project open" row (null condition, `error`, unchanged).
  Prerequisites: T011.
  Adds: `packages/mission-shell/test/logic/chrome.test.ts`.
- [ ] T013 [P] [US2] Create `packages/mission-shell/test/logic/banner-latch.test.ts`, comparing the whole
  `snapshot().connection.copy` (title and body) in each case (research R5; `data-model.md` Banner episode,
  `SnapshotInput.bannerDataLoaded`): degrade with nothing loaded → navigate to a destination with data → copy
  unchanged; recover → degrade again with data → the loaded variant (US2 scenario 4); degrade with nothing loaded →
  load data during the episode (for example by navigating to a destination with data) → switch between
  `service-missing` and `contract-mismatch` → copy of the new condition, without-data variant (the data change before
  the switch makes this case fail at the T015 red commit); client A
  degraded with data → `setClient(B)` with B degraded and nothing loaded → the without-data variant; a host override
  (`ShellOptions.copy`) is shown as given. Read the snapshot unsubscribed as well as subscribed, so a latch updated in
  `build()` would fail.
  Prerequisites: T011.
  Adds: `packages/mission-shell/test/logic/banner-latch.test.ts`.
- [ ] T014 [P] [US2] In `packages/mission-shell/test/logic/controller.test.ts` at `:328`, assert `chrome.status`
  `'ready'` (not `'error'`) under `service-missing`, and `chrome.errorMessage` empty (research R4).
  Prerequisites: T011.
  Modifies: `packages/mission-shell/test/logic/controller.test.ts`.
- [ ] T015 Commit T012–T014 alone, signed off: `test(009-mission-shell-follow-ups): phase 2 red — Snapshot owns the
  degraded rules`. Run `.specify/extensions/story/scripts/red.sh 2 phase` and check it prints `"red":true` and
  `"recorded":true`; `red-phase.log` must show the red evidence failing for the right reason: degraded chrome rows on
  both layouts, `controller.test.ts:328`, the navigation-within-episode latch case and the condition switch with a
  data change. The `setClient` and recovery latch cases pass at this commit; they are regression guards, not red
  evidence, and T020's mutations ("episode kept open in `detach()`", "episode kept open when the condition leaves the
  degraded set") prove them. Record the `test:logic` output in the phase evidence file as a supplementary record.
  Prerequisites: T012, T013, T014.
  Adds: `specs/009-mission-shell-follow-ups/reviews/phase-2/red-commits`, `red-phase.log`, `evidence.md`.

### Implementation for Phase 2

- [ ] T016 [US2] In `packages/mission-shell/src/controller/snapshot.ts`, apply the degraded rule in `chromeOf`
  (`:304`) in both `case 'project'` (`:309`) and `case 'mission'` (`:321`): when `input.condition` is
  `service-missing` or `contract-mismatch`, an `error` status becomes `ready` and `errorMessage` becomes empty;
  otherwise unchanged (FR-005; research R4; `data-model.md` `ChromeSnapshot.status`, `ChromeSnapshot.errorMessage`).
  Add `bannerDataLoaded?: boolean` to `SnapshotInput` and make `buildSnapshot` (`:485`) pass it to `bannerCopy`
  instead of `dataLoaded(input)` when present (`data-model.md` `SnapshotInput.bannerDataLoaded`; absent means compute
  from data).
  Prerequisites: T015.
  Modifies: `packages/mission-shell/src/controller/snapshot.ts`.
- [ ] T017 [US2] In `packages/mission-shell/src/controller/shell-controller.ts`, add the per-client
  `bannerEpisode: { dataLoaded: boolean } | null` (`data-model.md` Banner episode): start it when the condition is in
  {`service-missing`, `contract-mismatch`} while none is open, recording `dataLoaded` at that moment; keep it across
  a switch between the two; end it when the condition leaves the set and in `detach()` (`:327-335`). Evaluate the
  transitions in `attach()` after the presenter is created, in the presenter's `onChange` path and in `onState`
  (`:349`, `:377-384`), before `emit()`; never in `build()` (research R5). Pass the latched flag as
  `SnapshotInput.bannerDataLoaded` while an episode is open.
  Prerequisites: T016.
  Modifies: `packages/mission-shell/src/controller/shell-controller.ts`.
- [ ] T018 [P] [US2] In `packages/mission-shell/src/ui/MissionShell.svelte`, delete the derived `degraded`,
  `chromeStatus` and `chromeError` (`:101-105`) and read `snapshot.chrome.status` and `snapshot.chrome.errorMessage`
  directly; no other view change (US2 scenario 2, SC-003; plan Risks: keep the edit this small).
  Prerequisites: T016.
  Modifies: `packages/mission-shell/src/ui/MissionShell.svelte`.
- [ ] T019 [P] [US2] Rewrite (not append) the banner passage of `packages/mission-shell/README.md` (`:149-151`) and
  CP-1 A2 in `kitty-specs/mission-shell-01M50D2J/contracts/connection-presentation.md` (`:25-28`): the chrome rule is
  computed in the snapshot; the with-data or without-data body is chosen when the degraded episode starts, kept across
  navigation and across a switch between the two degraded conditions, and reset on recovery or when the client is
  replaced (FR-006; research R5). Issue references under `kitty-specs/` write `studio#N`. Run
  `node scripts/check-hygiene.mjs`.
  Prerequisites: T015.
  Modifies: `packages/mission-shell/README.md`,
  `kitty-specs/mission-shell-01M50D2J/contracts/connection-presentation.md`.
- [ ] T020 [US2] Verify and record: the four gate commands green (`typecheck`, `test:logic`, `pnpm lint`,
  `pnpm lint:styles`). Run each mutation of quickstart step 2 once, record that it fails, and restore it: rule removed
  from the `case 'project'` branch only; from the `case 'mission'` branch only; banner body computed from
  `dataLoaded(input)` every time (the navigation case fails); episode kept open in `detach()` (the `setClient` case
  fails); episode kept open when the condition leaves the degraded set (the recovery case of US2 scenario 4 fails)
  (SC-002). The last two runs are the proof for the regression-guard latch cases of T015. Commit the
  phase, signed off: `feat(009-mission-shell-follow-ups): phase 2 — Snapshot owns the degraded rules`, with the
  ticked tasks.
  Prerequisites: T017, T018, T019.
  Modifies: `specs/009-mission-shell-follow-ups/reviews/phase-2/evidence.md`,
  `specs/009-mission-shell-follow-ups/tasks.md`.

**Checkpoint**: US2 complete; the view derives no chrome state.

## Phase 3: routeChanged replace

**Goal**: `ShellHost.routeChanged` takes an optional `{ replace }` second argument, passed at every call site as in
spec US4 scenario 1, documented in the README and `shell-api.md` (US4; FR-009; operator answer S3 (a)).

**Independent test**: `pnpm --filter @moes-media/mission-shell test:logic` runs `route-changed.test.ts` green;
flipping any call site's `replace` (including the `navigate` re-selection) fails it (quickstart step 3).

**Test-first**: yes. Red evidence (plan.md): `test:logic` fails on each call site's `replace` value, including
`navigate` re-selecting the current destination (`true`).

**Touches**: `packages/mission-shell/src/core/host.ts` (signature, JSDoc `:20-22`, `safeRouteChanged` with required
`replace`), `packages/mission-shell/src/controller/shell-controller.ts`,
`packages/mission-shell/test/logic/route-changed.test.ts`, `packages/mission-shell/test/logic/host.test.ts`
(`:115`, `:120`, `:124` pass `replace`), `packages/mission-shell/README.md` (`:60`, `:113-126`, `:169`),
`kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md` (`:38-40`).

### Tests (red) for Phase 3

- [ ] T021 Run `.specify/extensions/story/scripts/base.sh 3` before any change.
  Prerequisites: T020.
  Adds: `specs/009-mission-shell-follow-ups/reviews/phase-3/base.sha`.
- [ ] T022 [P] [US4] Create `packages/mission-shell/test/logic/route-changed.test.ts` with a fake `ShellHost` that
  records `(route, change)`: one case per row of spec US4 scenario 1 (navigate to another destination
  `{ replace: false }`; navigate re-selecting the current destination `{ replace: true }` with the same route;
  `setRoute` normalised; `setClient` with a non-canonical route; `setClient` without a route; Refresh on `artifacts`
  and on `ops`; initial mount with a non-canonical `route` option, all `{ replace: true }`), and US4 scenario 2 (no
  Refresh call with `replace` other than `true`). Add a type check that a host declaring
  `routeChanged(route: string)` is still a valid `ShellHost` (research R9; `data-model.md` `ShellHost.routeChanged`).
  Prerequisites: T021.
  Adds: `packages/mission-shell/test/logic/route-changed.test.ts`.
- [ ] T023 [P] [US4] In `packages/mission-shell/test/logic/host.test.ts`, pass an explicit `false` as the third
  argument of the `safeRouteChanged` calls at `:115`, `:120` and `:124`; keep the `:124` assertion on the route alone
  (research R9; `data-model.md` `safeRouteChanged` `replace`).
  Prerequisites: T021.
  Modifies: `packages/mission-shell/test/logic/host.test.ts`.
- [ ] T024 Commit T022–T023 alone, signed off: `test(009-mission-shell-follow-ups): phase 3 red — routeChanged
  replace`. Run `.specify/extensions/story/scripts/red.sh 3 phase` and check it prints `"red":true` and
  `"recorded":true`, with `red-phase.log` showing a failure per call site, including the re-selection row. Record the
  `test:logic` (and `typecheck`) output at that commit in the phase evidence file as a supplementary record.
  Prerequisites: T022, T023.
  Adds: `specs/009-mission-shell-follow-ups/reviews/phase-3/red-commits`, `red-phase.log`, `evidence.md`.

### Implementation for Phase 3

- [ ] T025 [US4] In `packages/mission-shell/src/core/host.ts`, change the member to
  `routeChanged?(route: string, change?: { readonly replace: boolean }): void` and rewrite its JSDoc (`:20-22`) to
  list every call site of the US4 table with its `replace` value; make `safeRouteChanged(host, route, replace: boolean)`
  (`:69-75`) take `replace` as a required parameter and always pass `{ replace }` (FR-009; research R9;
  `data-model.md` `ShellHost.routeChanged`, `safeRouteChanged`). The `routeChanged` throw guard stays (spec Edge
  Cases).
  Prerequisites: T024.
  Modifies: `packages/mission-shell/src/core/host.ts`.
- [ ] T026 [US4] In `packages/mission-shell/src/controller/shell-controller.ts`, pass `replace` at each call site:
  `navigate` (`:481`) `false` when it moves to another destination and `true` when it re-selects the current one
  (compare `formatRoute(destination)` before and after `show`, or have `show` return `same`; mechanism is the
  implementer's); `setRoute` normalise (`:491`) `true`; `setClient` both branches (`:669`) `true`; Refresh (`:686`)
  `true`, call left where it is; initial mount (`:742`) `true` (research R9).
  Prerequisites: T025.
  Modifies: `packages/mission-shell/src/controller/shell-controller.ts`.
- [ ] T027 [P] [US4] Document the change (US4 scenario 3): in `packages/mission-shell/README.md`, the mount example
  (`:60`) becomes `(route, change) => …` choosing replace or push from `change?.replace`; the Routes section
  (`:113-126`) replaces the two host-side heuristics (`:119-126`) with the `replace` table of spec US4 scenario 1; the
  Host interface row (`:169`) becomes `routeChanged(route, change)`. In
  `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md` (`:38-40`), the signature and a list of every call site
  with its `replace` value (`studio#N` for issue references). Run `node scripts/check-hygiene.mjs`.
  Prerequisites: T024.
  Modifies: `packages/mission-shell/README.md`, `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md`.
- [ ] T028 [US4] Verify and record: the four gate commands green. Flip each call site's `replace` once (including
  the `navigate` re-selection), record that `route-changed.test.ts` fails, and restore (quickstart step 3, SC-002).
  Commit the phase, signed off: `feat(009-mission-shell-follow-ups): phase 3 — routeChanged replace`, with the ticked
  tasks.
  Prerequisites: T026, T027.
  Modifies: `specs/009-mission-shell-follow-ups/reviews/phase-3/evidence.md`,
  `specs/009-mission-shell-follow-ups/tasks.md`.

**Checkpoint**: US4 complete; hosts can tell push from replace.

## Phase 4: Tests, plant and docs

**Goal**: logic tests for the `via` hop, partial data and both epoch guards; a payload-specific stylelint plant entry
beside the existing one; the `openExternalLink` residual risks documented (US3; US5 scenario 2; US6; FR-007, FR-008,
FR-011, FR-012).

**Independent test**: each mutation of research R6–R8 fails its test (recorded); the stylelint proof leg matches both
`PlantStylelint.svelte.plant` entries; the JSDoc and `shell-api.md` name the risks and the side that handles each.

**Test-first**: exempt. `specs/009-mission-shell-follow-ups/reviews/phase-4/tdd-exempt.md`, kind `no-behaviour`:
the phase adds tests for behaviour that already exists, a plant entry and docs; no behaviour changes. For each new
test a mutation run is recorded showing it fails (break hop, `.some` → `.every`, drop the epoch check at `:363`, drop
it at `:378`, one run each); the stylelint proof leg is green with both plant entries matched.

**Touches**: `packages/mission-shell/test/logic/controller.test.ts` (via, partial data, epoch guards with
`leakyClient`), `gates/plants/stylelint/plant.json` (second entry added, first kept),
`packages/mission-shell/src/core/host.ts` (JSDoc), `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md`.

### Exemption for Phase 4

- [ ] T029 Run `.specify/extensions/story/scripts/base.sh 4`, then write
  `specs/009-mission-shell-follow-ups/reviews/phase-4/tdd-exempt.md` with frontmatter `kind: no-behaviour` and a
  `reason:` naming the three test additions, the plant entry and the docs, and stating that each test's mutation run
  is recorded below in the same file. No red commit.
  Prerequisites: T028.
  Adds: `specs/009-mission-shell-follow-ups/reviews/phase-4/base.sha`,
  `specs/009-mission-shell-follow-ups/reviews/phase-4/tdd-exempt.md`.

### Tests and plant for Phase 4

- [ ] T030 [US3] In `packages/mission-shell/test/logic/controller.test.ts`, add the `via` hop tests (FR-007;
  research R6): a fresh controller on Missions, `intent('sk-filter-toggle-group', 'sk-filter-change',
  { filter: 'active' })` with no prior hosting-tag call, asserting the filter is applied; and `sk-shell-nav-item`
  `sk-navigate` resolving through `sk-mission-shell`. Keep the four `via` entries of
  `packages/mission-shell/src/intents/table.ts` and the existing call at `controller.test.ts:657`.
  Prerequisites: T029.
  Modifies: `packages/mission-shell/test/logic/controller.test.ts`.
- [ ] T031 [US3] In the same file, add the partial-data test (FR-008; research R7): a destination with at least two
  displayed keys of which only one is loaded, degraded, asserting the loaded banner body (`dataLoaded` true,
  `snapshot.ts:470-472`).
  Prerequisites: T030.
  Modifies: `packages/mission-shell/test/logic/controller.test.ts`.
- [ ] T032 [US3] In the same file, add the two epoch-guard tests with client `a` built by `leakyClient`
  (`controller.test.ts:66`) (FR-008; research R8): `onChange` guard — after `setClient(b)`, `a` delivers a stream
  change and a `resync`, and `b`'s recorded reads stay empty, with a positive control in the same test (the same
  change delivered by `b` records reads); `onState` guard — after `setClient(b)`, `a.setState('reconnecting')` and a
  scheduler advance past the grace time leave `snapshot().connection` unchanged. Also cover `setClient` called twice
  quickly (spec Edge Cases: only the newest client's events apply).
  Prerequisites: T031.
  Modifies: `packages/mission-shell/test/logic/controller.test.ts`.
- [ ] T033 [P] [US5] In `gates/plants/stylelint/plant.json`, keep the existing `PlantStylelint.svelte.plant` entry
  (`:145-155`, `expectFailPattern` `property-allowed-list`) unchanged and add a second entry with the same overlay
  (`PlantStylelint.svelte.plant` → `packages/mission-shell/src/PlantStylelint.svelte`), `gate` `stylelint`,
  `ciCommand` `pnpm lint:styles` and `expectFailPattern` `#ff0000 is a literal` (FR-011; research R10).
  Prerequisites: T029.
  Modifies: `gates/plants/stylelint/plant.json`.

### Docs for Phase 4

- [ ] T034 [P] [US6] Extend the `openExternalLink` JSDoc in `packages/mission-shell/src/core/host.ts` (`:9-14`) and
  the same passage of `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md` (`:26-32`) with the residual risks:
  userinfo in the URL (`https://trusted@evil`), IDN and homograph hosts, very long URLs; say the shell checks only the
  scheme, and the host shows the full destination (punycode for IDN) before opening and truncates only for display,
  never the URL it opens (FR-012; research R11). Obligations unchanged. Run `node scripts/check-hygiene.mjs`.
  Prerequisites: T029.
  Modifies: `packages/mission-shell/src/core/host.ts`,
  `kitty-specs/mission-shell-01M50D2J/contracts/shell-api.md`.

### Verification for Phase 4

- [ ] T035 Record one mutation run per new test in `tdd-exempt.md`, restoring after each (quickstart step 4,
  SC-002): make `resolveHandler` (`shell-controller.ts:163-171`) ignore `via` → both `via` tests fail; `.some` →
  `.every` in `dataLoaded` → the partial-data test fails; remove `mine !== epoch` at `shell-controller.ts:363` only →
  the `onChange` test fails; restore; remove it at `:378` only → the `onState` test fails. Run the stylelint gate
  proof leg (`docs/ci.md`, "Gate proof") and record that both `PlantStylelint.svelte.plant` entries are matched (the
  existing one by `property-allowed-list`, the new one by `#ff0000 is a literal`).
  Prerequisites: T032, T033.
  Modifies: `specs/009-mission-shell-follow-ups/reviews/phase-4/tdd-exempt.md`.
- [ ] T036 Run the whole quickstart: the four gate commands green and `node scripts/check-hygiene.mjs` reporting
  no finding outside the rule of the Format notes (SC-004): every remaining finding is `private-repo-ref` for the
  bare operator id, with no reference form, in a markdown flow record inside triage 011's path scope (top level of
  the feature directory, its `reviews/` or `checklists/`, or `triage/NNN-*.md`). Any other finding blocks; do not
  count findings or match them against a list. Commit the phase, signed off:
  `test(009-mission-shell-follow-ups): phase 4 — Tests, plant and docs`, with the ticked tasks.
  Prerequisites: T034, T035.
  Modifies: `specs/009-mission-shell-follow-ups/tasks.md`.

**Checkpoint**: US3, US5 and US6 complete; every requirement FR-001 to FR-013 has a task.

## Dependencies

- **Before Phase 1**: T000 (mission 014 on main, main merged here by the lane orchestrator before `base.sh 1`,
  `story-test.sh` runs the mission-shell suites). The landing fold starts at `reviews/phase-1/base.sha` (or a later
  remap commit), never at the PR base; that base is also recorded in the PR body and the run summary.
- **Phase order**: 1 → 2 → 3 → 4 (`base.sh N` refuses a phase while the previous one is incomplete). Phase 1 goes
  first so the compiler checks the Studio #6 rename. Phases 2 and 3 both edit
  `packages/mission-shell/src/controller/shell-controller.ts` and `packages/mission-shell/README.md`; Phases 3 and 4
  both edit `packages/mission-shell/src/core/host.ts` and `shell-api.md`, so they stay sequential.
- **Within a phase**: base → red tests → red commit and `red.sh` → implementation → verification and phase commit.
  Phase 4: base and `tdd-exempt.md` → tests and plant → mutation runs → phase commit.
- **Story mapping**: US1 → Phase 1; US2 → Phase 2; US4 → Phase 3; US3 and US6 → Phase 4; US5 → Phase 1 (scenario 1)
  and Phase 4 (scenario 2). No story depends on another story's behaviour.

| Phase | Tasks | Stories | Requirements | Test-first |
|---|---|---|---|---|
| 1. Typed surface | T001–T010 (10) | US1, US5 | FR-001, FR-002, FR-003, FR-004, FR-010 | red: `typecheck` |
| 2. Snapshot owns the degraded rules | T011–T020 (10) | US2 | FR-005, FR-006 | red: `test:logic` |
| 3. routeChanged replace | T021–T028 (8) | US4 | FR-009 | red: `test:logic` |
| 4. Tests, plant and docs | T029–T036 (8) | US3, US5, US6 | FR-007, FR-008, FR-011, FR-012 | exempt: `no-behaviour` |

FR-013 (test-first, gates green) applies to every phase.

## Parallel execution examples

```text
Phase 1 red:  T002 entry.test.ts  |  T003 intent-types.test.ts  |  T004 binding.test.ts
Phase 1 impl: T006 options.ts  |  T007 mount.ts + shell.ts  |  T008 shell-controller.ts  |  T009 README.md
Phase 2 red:  T012 chrome.test.ts  |  T013 banner-latch.test.ts  |  T014 controller.test.ts
Phase 2 impl: T018 MissionShell.svelte  |  T019 README.md + connection-presentation.md   (after T016)
Phase 3 red:  T022 route-changed.test.ts  |  T023 host.test.ts
Phase 3 impl: T027 README.md + shell-api.md  alongside  T025 → T026
Phase 4:      T030 → T031 → T032 (one file)  alongside  T033 plant.json  |  T034 host.ts JSDoc + shell-api.md
```

## Implementation strategy

1. **MVP**: Phase 1 (US1). It is the most time-sensitive (before Studio #6) and turns silent breakage into gate
   failures.
2. Then Phase 2 (US2, the accessibility fix), Phase 3 (US4) and Phase 4 (US3, US5, US6), each reviewed on its own
   before the next starts.
3. Before starting: mission 014 is on main and the lane orchestrator has merged main here (T000), so `red.sh` and `tdd-check.sh` see this feature's
   tests.
4. Before landing: this branch depends on triage 011 being on main and merged here; the passing hygiene run on that
   merged commit is cited in plan.md row VII (plan Risks).
5. Before landing: `/ocelle-land` does not read plan.md or tasks.md. Its step 0 reads `triage.ref`, `approvals.md`,
   the run summary and the phase reviews, and its step 7 otherwise folds from the PR base, which
   `tooling/speckit/bin/fold-history.sh` rejects because of the T000 merge commit. So the landing-fold base must also
   appear in the PR body and in the run summary (`summary.sh --commit`): phase 1's
   `specs/009-mission-shell-follow-ups/reviews/phase-1/base.sha`, or a later remap commit of a phase fold, named by
   commit (plan.md Risks "Merge of main before Phase 1").
