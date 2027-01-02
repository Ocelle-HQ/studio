# Feature Specification: Story test suites for apps/* (desktop, dashboard web) and the desktop cargo legs

**Feature Branch**: `claude/034-apps-story-suites`

**Created**: 2026-12-31

**Status**: Draft

**Input**: Triage 034 (`triage/034-apps-story-suites.md`, approved 2026-12-31 by the operator as a mission): "give
tooling/speckit/bin/story-test.sh, story-suites.mjs and tdd-check.sh, under spec 014's 0/1/2 exit contract and path
selection, an apps/desktop vitest suite and an apps/dashboard/web vitest suite (each with its package typecheck),
test_pathspec entries for their test helpers, the dashboard integration leg and the dormant e2e spec handling that
017's T001 lists, FR-018-style counting for modules and packages a phase's scaffold adds (the package absent on base
included), and a cargo suite scoped to default-members with an opt-in studio-desktop leg (build:minimal first,
webkit2gtk present) and an opt-in e2e-faults leg (xvfb-run), each opt-in documented in story-test.sh's header and
docs/development-workflow.md; record a problems[] entry for every vitest tool that runs no tests or fails at tool
level (#152), mission-shell logic included; amend spec 014 accordingly; no new required CI job; must be on main
before 016 phase 3 (T031) and 017 phase 1 (T001)."

## Context

Mission 014 (`specs/014-story-test-ts-suites`) gave the story flow's test command suites selected by the paths a
phase changes: `node`, `contract`, `cargo` and `mission-shell`. A changed test file that no selected suite runs is
`uncovered`, and the run is unusable (exit 2). Nothing runs tests under `apps/` except the Rust crates under
`apps/*/src-tauri/` and `apps/dashboard/server/`, which the `cargo` suite runs as part of `cargo test --workspace`.

Two missions in design need more:

- **016 (desktop host, PR #127)**, pinned at `ddae5e08` on `claude/w2-design-hosts-016`. From its phase 3 it adds
  the `apps/desktop` TypeScript package (vitest Node project over `apps/desktop/test/**`, a typecheck over `src`,
  `test` and `e2e`) and turns `studio-desktop` into a Tauri crate that needs a built frontend (`build:minimal`) and
  the webkit2gtk system packages to compile. Its phase 1 adds the `studio-workspace-check` crate and sets the
  workspace `default-members` to `studio-core` and the
  dashboard server only (without the desktop crate, `studio-stub` or `studio-workspace-check`). Its phase 4 has tests
  compiled only with the crate's `e2e-faults` feature, which run under `xvfb-run`.
  Task T031 stops 016 before phase 3 until this mission is on `main`, and records how a phase opts in to each leg.
  Its research R1 and Notes still describe this mission's cargo scope as "default-members scope"; the operator's
  answer to SPEC-2-01 replaced that (FR-008), and T031 checks only the items FR-018 maps.
- **017 (dashboard host, PR #128)**, pinned at `9ce6ee97` on `claude/w2-design-hosts-017`. Its phase 1 adds the
  `apps/dashboard/web` package from nothing (so the package is absent on that phase's base), with unit tests under
  `test/unit/**` (vitest, Node), a typecheck, Node integration tests under `test/integration/**` that start the real
  `studio-dashboard` and `studio-stub` binaries (phase 7, with the integration config from phase 6), a dormant
  Playwright spec under `test/e2e/**`, and six fixtures under `apps/dashboard/fixtures/` that a Rust test and a
  TypeScript test both read. Task T001 lists the rules (a), (b), (c1)–(c3) this mission must document, and names
  four requirements explicitly: no exit 2 for zero integration tests collected, in the runs its (c2) lists (FR-004);
  an owner of `apps/dashboard/fixtures/*.json` that selects both `cargo` and the dashboard web suite (FR-007); a
  `test_pathspec` entry matching `apps/dashboard/web/test/integration/launcher.ts` (FR-006); and the counting rules
  of (a) for phase 1, where the package is absent on base (FR-011, FR-012).

016 and 017 call this work "op 034 (#225)"; it was approved as a mission and this spec calls it one. 017 no longer
depends on 016 (017's operator decision G3); this mission is a prerequisite of each separately and orders neither.
Both pins are drafts whose planners are still applying fixes; this mission re-pins them at tasks time and records the
commits it was built against.

Also in scope, #152: when vitest `logic` (mission-shell) runs no tests it exits 2 correctly, but the result file
records no cause, while svelte-check records tool-level failures in a `problems[]` list. The new suites need the same
diagnostics, so the shape is defined once for every vitest tool.

Out of scope: #69 (browser-mode `unit`, mission 032), #220 (`tdd-check` after a merge of main; own triage), new or
changed CI jobs, any change to `pnpm test` or to the apps' own vitest configs, the apps' packages themselves (they do
not exist on `main`; fixtures under `tooling/speckit/test/` stand in for them).

**Sequencing.** Mission 032 (`claude/032-mission-ui-story-suite`, PR #208) edits the same files (`SUITES` gains
`mission-ui`, `story-test.sh`, `story-config.yml`, the runner and selection tests). Per the operator (2026-12-31,
relayed by the orchestrator), implementation of this mission starts only after 032 is on `main` and merged into this
branch with the orchestrator's confirmation; design runs now.

## User Scenarios & Testing *(mandatory)*

The users are the story flow's roles: an implementer recording red and green evidence (`red.sh`, `tdd-check.sh`),
a reviewer reading that evidence, and the operator deciding gates on it.

### User Story 1 - A desktop TypeScript phase gets real red and green evidence (Priority: P1)

An implementer of 016 phase 3 commits red vitest tests under `apps/desktop/test/` that fail on assertions against a
scaffold. `red.sh` records the red commit (exit 1), `tdd-check` reports `pass` once the phase is green, and a change
to `apps/desktop/**` (outside `src-tauri/`) selects the desktop suite, which runs every `apps/desktop/test/**/*.test.ts`
and the package typecheck.

**Why this priority**: 016 phase 3 cannot start without it (T031); today such a test is `uncovered` and every run is
exit 2.

**Independent Test**: on fixture repositories under `tooling/speckit/test/` that stand in for an `apps/desktop`
package, a red test file gives exit 1, the green tree exit 0, and a missing package or module exit 2; selection gives
the desktop suite for desktop paths only.

**Acceptance Scenarios**:

1. **Given** a phase whose red commit adds `apps/desktop/test/wire.test.ts` failing on an assertion, **When** `red.sh`
   runs, **Then** the desktop suite is selected and the run exits 1.
2. **Given** the same phase at HEAD with every test passing and the typecheck clean, **When** the test command runs,
   **Then** it exits 0.
3. **Given** a desktop test that imports a package not installed, an import of a relative module that does not
   exist, or a vitest run that collects zero tests, **When** the suite runs, **Then** it exits 2 and records the cause.
4. **Given** a change only under `apps/desktop/src-tauri/`, **When** suites are selected, **Then** the desktop vitest
   suite is not selected (the crate stays with cargo).
5. **Given** a non-`*.test.ts` helper under `apps/desktop/test/` (for example a scripted IPC transport), **When** a red
   commit changes it, **Then** it counts as a test file and the desktop suite covers it.
6. **Given** a change to `apps/desktop/e2e/run.test.mjs`, **When** suites are selected, **Then** the `node` suite runs
   it as today and the desktop suite is selected too (for its typecheck); the desktop vitest project does not collect
   it.
7. **Given** `main` with neither `apps/desktop/package.json` nor `apps/dashboard/web/package.json`, **When** a range
   that changes only shared inputs (for example `Cargo.lock` or a file under `tooling/speckit/`) runs, **Then**
   `desktop` and `dashboard-web` are recorded as not run because their packages are absent, and the run's exit is the
   one the existing suites give, as before the mission (FR-019, SC-003).
8. **Given** a worktree where `apps/desktop/package.json` exists and `apps/dashboard/web/package.json` does not,
   **When** a shared-input-only range runs, **Then** the desktop suite runs and its result counts, and
   `dashboard-web` is recorded as not run because its package is absent; **and** when the range instead changes a
   path under `apps/dashboard/web/`, `dashboard-web` is 2 (absent root, 014 US3-10) unless FR-012 counts it.
9. **Given** a type error in a file under `apps/desktop/test/` whose diagnostic is not in the unresolved set, every
   other test passing and no other diagnostic, **When** the suite runs, **Then** it exits 1 (a test-located
   diagnostic, FR-002), as for mission-shell's typecheck.
10. **Given** a desktop typecheck whose only diagnostics outside `apps/desktop/test/` are unresolved `@spec-kitty/*`
    specifiers located in files under `packages/mission-ui/**`, every test passing, **When** the suite runs, **Then**
    it exits 0 and the run result records each suppressed diagnostic (file and code); **and** a diagnostic of any
    other kind or location outside the test tree (for example an unresolved `@spec-kitty/*` specifier in
    `apps/desktop/src/`) is 2 (FR-002).

---

### User Story 2 - A dashboard web phase gets real evidence, including the package's first phase (Priority: P1)

An implementer of 017 commits red unit tests under `apps/dashboard/web/test/unit/`. The dashboard web suite runs
them and the package typecheck. In 017 phase 1 the whole package is added by the phase (absent on base), and in
later phases tests import modules the scaffold adds; `tdd-check`'s final-tests-on-base run counts those as red only
under the same narrow conditions as 014 FR-018.

**Why this priority**: 017 phase 1 cannot start without it (T001).

**Independent Test**: fixture repositories where the web package is absent on base, present with a scaffold, and
green at HEAD; `tdd-check` reports `pass`, and any other cause of exit 2 on base stays 2.

**Acceptance Scenarios**:

1. **Given** red tests under `test/unit/` failing on assertions, **When** `red.sh` runs, **Then** the run exits 1.
2. **Given** a phase whose base has no `apps/dashboard/web` package, whose scaffold commit adds it and whose
   final tests give exit 1 on the scaffold, **When** `tdd-check` runs the final tests on base, **Then** the suite's
   raw exit 2 is counted as red (1), and the raw exit, counted exit and reason are recorded.
3. **Given** the same phase without a recorded scaffold, or with a scaffold on which the tests do not give exit 1,
   **When** `tdd-check` runs the final tests on base, **Then** it stays 2.
4. **Given** a test importing a relative module that the scaffold adds (absent on base, present at HEAD), **When**
   the final tests run on base, **Then** it counts as red under the FR-018 conditions, and a bare package specifier
   or a module absent at HEAD keeps it at 2.
5. **Given** the scaffold run of scenario 2 where the phase also overlays a helper (for example
   `test/integration/launcher.ts`) and the dormant `test/e2e/x.spec.ts`, **When** every overlaid `*.test.ts` file a
   vitest leg collects fails on an assertion and the helper and the spec file show no diagnostic or only
   test-located diagnostics outside the unresolved set, **Then** the absent-package rule (FR-012) counts the suite as
   red; **and** when the helper shows an unresolved-set diagnostic or a diagnostic outside the test tree, it stays 2.

---

### User Story 3 - Dashboard integration tests and the dormant e2e spec are covered, never silently skipped (Priority: P1)

017 phase 7 adds `test/integration/**/*.test.ts`, which need the real `studio-dashboard` and `studio-stub` binaries,
and the repository keeps a dormant Playwright spec under `test/e2e/**`. The suite runs the integration tests in a
leg that builds both binaries first in every worktree it runs in; the e2e spec is typechecked only, with a log line
that its runtime assertions did not run; and a phase whose integration directory holds no test yet (017 phase 6) is
not unusable for that reason.

**Why this priority**: without it, 017 phase 7 is `uncovered` (exit 2) and phase 6 exits 2 for zero tests.

**Independent Test**: fixture runs with integration tests present and failing, present and passing, absent with
the integration config present, absent with no config, and absent with no `apps/dashboard/web` at all; one that
exists but collects zero tests; and with an e2e spec that has a type error and one that is clean.

**Acceptance Scenarios**:

1. **Given** a changed `test/integration/x.test.ts` failing on an assertion, **When** the suite runs, **Then** the
   integration leg builds the two binaries, runs the test and the suite exits 1.
2. **Given** the binaries fail to build, **When** the integration leg runs, **Then** the suite exits 2 with the build
   error recorded.
3. **Given** no `test/integration/**/*.test.ts` file in the worktree (with or without
   `apps/dashboard/web/vitest.integration.config.ts`), **When** the suite runs, **Then** the integration leg is
   skipped with a log line, collects zero integration tests without that being 2, adds no `problems` entry, and the
   binaries are not built. This holds in each run 017 T001 (c2) lists: phase 1's red commit and HEAD (no config) and
   its final tests on base (no `apps/dashboard/web` at all, scenario 6), phase 5's red commit, final tests on base and
   HEAD (no config), phase 6's final tests on base (no config) and its red commit and HEAD (config, no integration
   test), and phase 7's red commit of a `node` test before any integration test exists (config, no integration
   test).
4. **Given** the integration config is absent but an integration test file exists, **When** the suite runs, **Then**
   it exits 2 (the test did not run).
5. **Given** a changed `test/e2e/x.spec.ts`, **When** the suite runs, **Then** it is not `uncovered`, the typecheck
   covers it, the log says its runtime assertions did not run, and a type error in it is 1 (a test-located
   diagnostic) as for mission-shell's typecheck.
6. **Given** a worktree with no `apps/dashboard/web` directory at all (017 phase 1's base), **When** the dashboard
   web suite is selected, **Then** the integration leg neither runs nor adds a cause of 2: the suite is not run when
   only a shared input selected it (FR-019), and otherwise it is 2 only for its absent package root, which FR-012
   counts as red in `tdd-check`'s final-tests-on-base run when its conditions hold.
7. **Given** an integration test file exists and the config is present but the leg collects zero tests from it (for
   example every test in it is skipped), **When** the suite runs, **Then** it exits 2 with a `no tests ran` problem
   entry, as FR-002 maps zero tests: only the absence of every integration test file makes zero a non-2 outcome.

---

### User Story 4 - Cargo runs every member except a Tauri desktop crate, and a phase opts in to the desktop legs (Priority: P1)

The cargo suite builds and tests every workspace member, whatever `default-members` says (016 phase 1 sets it; it
governs only a plain `cargo test`), except `studio-desktop` once the crate is leg-only: once it depends on `tauri` or
the `apps/desktop` package manifest exists, only the opt-in `studio-desktop` leg runs it. Until then the cargo suite
tests it as today, with no opt-in. In a flow run the phase HEAD's tree decides whether the crate is leg-only, for
every run of the phase, so its base and early red commits run the same suites and legs as HEAD; a hand run judges
its own tree. A phase that does not touch the desktop does not need webkit2gtk, and
`studio-stub` and `studio-workspace-check` stay tested although `default-members` leaves them out. A 016 phase that
needs the Tauri crate opts in to the `studio-desktop` leg (frontend `build:minimal` first, then a `studio-stub`
build, then cargo for `studio-desktop` under `xvfb-run`, as 016's own gate runs it), and a phase that changes a file
whose compilation depends on the `e2e-faults` feature (FR-020) opts in to the `e2e-faults` leg (the crate's
`e2e-faults` tests under `xvfb-run`). The opt-in is recorded in the phase, so `red.sh` and every `tdd-check` run of
the phase honour the same legs.

**Why this priority**: 016 phases 3 to 6 record their Rust evidence through these legs (T031, T063); phase 6 changes
`apps/desktop/src-tauri/src/faults.rs`, which only the `e2e-faults` feature compiles, so it opts in to the
`e2e-faults` leg too (FR-020).

**Independent Test**: fixture workspaces with and without `default-members`; a desktop crate with and without a
`tauri` dependency, with and without the `apps/desktop` package manifest; a fixture phase whose HEAD makes the
crate leg-only and whose base does not, and one whose HEAD makes it not leg-only and whose base does; a phase with
and without each opt-in; a hand run; a machine without
webkit2gtk or `xvfb-run` (stubbed).

**Acceptance Scenarios**:

1. **Given** a workspace with no `default-members`, a `studio-desktop` that does not depend on `tauri` and no
   `apps/desktop/package.json` (as on `main`), in a hand run or in a phase whose HEAD is the same, **When** the
   cargo suite runs without an opt-in, **Then** it builds and
   tests every member, `studio-desktop` included; **and** a changed test under `apps/desktop/src-tauri/tests/` is
   judged by that run (1 for a failed assertion, 0 when it passes), with no opt-in needed.
2. **Given** the same workspace except that `studio-desktop` depends on `tauri`, **or** except that
   `apps/desktop/package.json` exists (each case alone, and both), in a hand run or in a phase whose HEAD is the
   same, **When** the cargo suite runs without an opt-in,
   **Then** it builds and tests every member except `studio-desktop`.
3. **Given** `default-members = ["crates/studio-core", "apps/dashboard/server"]` (as 016 phase 1 sets it), a change
   under `crates/studio-stub/` and no opt-in, **When** the cargo suite runs, **Then** it builds and tests every member
   (except `studio-desktop` when it is leg-only), `studio-stub` and `studio-workspace-check` included, and the
   change's result decides the suite's exit (it is not 2 for being outside `default-members`).
4. **Given** a leg-only `studio-desktop`, a changed test under `apps/desktop/src-tauri/tests/` and no opt-in to the
   `studio-desktop` leg, with or without `default-members`, **When** the test command runs, **Then** the cargo suite
   is selected (the file is not `uncovered`: the cargo suite owns it), the cargo suite is 2 with a log line naming the
   `studio-desktop` leg as the one that would run the file, and the run exits 2.
5. **Given** a leg-only `studio-desktop`, a change only under `apps/desktop/ipc-fixtures/` and no opt-in to the
   `studio-desktop` leg, **When** the test command runs, **Then** the `desktop` and `cargo` suites are selected, and
   the cargo suite is 2 with a log line naming the `studio-desktop` leg (the Rust side of the IPC contract did not
   run), never 0, whatever the `desktop` suite gives; **and** with the opt-in, the `studio-desktop` leg runs and its
   result counts for the fixture; **and** while `studio-desktop` is not leg-only, the cargo suite's run of the crate's
   tests counts for the fixture with no opt-in.
6. **Given** a leg-only `studio-desktop`, a change only to non-test files of the crate (for example
   `apps/desktop/src-tauri/src/wire.rs`, its `Cargo.toml` or `build.rs`) and no opt-in, **When** the test command
   runs, **Then** the cargo suite is 2 with a log line naming the `studio-desktop` leg, never 0: the changed crate was
   neither built nor tested.
7. **Given** a phase opted in to the `studio-desktop` leg on a machine with webkit2gtk and `xvfb-run`, **When** the
   run starts, **Then** `build:minimal` runs first, then `studio-stub` is built, and then cargo builds and tests
   `studio-desktop` under `xvfb-run`; an assertion failure is 1 and a build error 2.
8. **Given** the same opt-in on a machine without webkit2gtk or without `xvfb-run` (or with no frontend bundle after
   `build:minimal`, or a `studio-stub` build that fails), **When** the leg runs, **Then** it exits 2 with that cause
   recorded, never 0 or 1.
9. **Given** a phase opted in to the `e2e-faults` leg, **When** it runs, **Then** the crate's `e2e-faults` tests run
   under `xvfb-run`; with `xvfb-run` missing the leg is 2 with that cause.
10. **Given** a phase opted in to the `studio-desktop` leg but not to the `e2e-faults` leg that changes a file whose
    compilation depends on the `e2e-faults` feature (FR-020; for example `apps/desktop/src-tauri/tests/exit_paths.rs`,
    gated on the feature, or `apps/desktop/src-tauri/src/lib.rs` holding an item gated on it), **When** the test
    command runs, **Then** the cargo suite is 2 with a log line naming the file and the
    `e2e-faults` leg, even when the `studio-desktop` leg gives 0; **and** with both opt-ins the `e2e-faults` leg's
    result counts for the file.
11. **Given** a Rust test that calls items the phase adds, **When** `tdd-check` runs the final tests on base in either
    opt-in leg, **Then** 014 FR-016 counts it as red under the same conditions as the default cargo run.
12. **Given** a phase whose HEAD makes `studio-desktop` leg-only (it adds the `tauri` dependency and
    `apps/desktop/package.json`, as 016 phase 3) and whose base does not, opted in to the `studio-desktop` leg,
    **When** `tdd-check` runs the red commits, the final tests on base and on the scaffold, and HEAD, **Then** every
    one of those runs leaves the crate out of the cargo suite and runs the `studio-desktop` leg; in the worktrees
    where the crate is not leg-only by its own tree (the base, and any red commit before the change), the leg skips
    `build:minimal` and the webkit2gtk check with a log line saying so, still builds `studio-stub` and requires
    `xvfb-run`, and runs cargo for `studio-desktop` alone under `xvfb-run`; and
    on base the overlaid tests' compile errors are 1 only when 014 FR-016 accepts them, 2 otherwise.
13. **Given** the same phase without the opt-in and a changed input of `studio-desktop`, **When** `tdd-check` runs,
    **Then** the cargo suite is 2 naming the `studio-desktop` leg in every one of those runs, base included, even
    though the base's own tree would put the crate in the cargo suite's scope.
14. **Given** a hand run (no flow variables) in a worktree where `studio-desktop` is not leg-only by its own tree,
    **When** the cargo suite runs, **Then** it builds and tests the crate as in scenario 1, whatever any phase's HEAD
    says; **and** in a worktree where it is leg-only by its own tree, as in scenario 2.
15. **Given** a phase whose HEAD makes `studio-desktop` not leg-only (it removes the `tauri` dependency and
    `apps/desktop/package.json`) and whose base is leg-only, **When** `tdd-check` runs the final tests on base and any
    red commit before the change, **Then** the cargo suite builds the crate there as in its scope with no
    `build:minimal`, and a build failure is 2 (on base, unless 014 FR-016 accepts it), never 0 or 1; the documented
    rule tells such a phase to get its own operator decision or record `tdd-exempt.md`.
16. **Given** the phase of scenario 12 opted in to the `e2e-faults` leg too, **When** `tdd-check` runs a worktree
    where the crate is not leg-only by its own tree, **Then** the `e2e-faults` leg skips `build:minimal` and the
    webkit2gtk check with a log line saying so, still requires `xvfb-run` (2 with that cause when it is missing),
    and on base the compile errors of its overlaid tests are 1 only when 014 FR-016 accepts them, 2 otherwise.
17. **Given** a leg-only `studio-desktop` and a range that changes a `.rs` file of the crate that mentions
    `e2e-faults` only inside an item-level gate (for example `#[cfg(any(feature = "e2e-faults"))] fn f()`, a
    `cfg_attr` on the feature, or a `compile_error!` guard on it), or that removes such a mention, and no opt-in to
    the `e2e-faults` leg, **When** the test command runs, **Then** the cargo suite is 2 with a log line naming the
    file and the `e2e-faults` leg (FR-020 fails closed), even when the `studio-desktop` leg gives 0.

---

### User Story 5 - Every vitest tool that runs no tests records why (#152) (Priority: P3)

A reviewer reading `tdd-check` output or the result file sees the cause when a vitest tool (mission-shell `logic`,
the desktop suite, the dashboard web unit and integration legs) collected no tests or failed at tool level, in the
same `problems[]` shape svelte-check uses today: an array of strings, one per cause (Key Entities, "Problem entry").

**Why this priority**: diagnostics only; no exit changes. Folded in so the result-file shape changes once.

**Independent Test**: runner fixtures for zero tests, a missing report and a tool crash, asserting the `problems[]`
entry and an unchanged exit 2.

**Acceptance Scenarios**:

1. **Given** vitest `logic` collects zero tests, **When** mission-shell runs, **Then** it exits 2 and its tool entry
   carries `problems`, an array of strings, one of which begins with `no tests ran`.
2. **Given** a new suite's vitest run writes no report, **When** the suite runs, **Then** it exits 2 and the tool's
   `problems` array holds a string beginning with `no report`; **given** instead it exits with code 3, a string
   beginning with `tool exit 3`.
3. **Given** an assertion failure, a module error, a file-level error, an unhandled error or a diagnostic (any cause
   of FR-002 outside FR-013's closed list), **When** the suite runs, **Then** no `problems[]` entry is added for it
   (those keep their own records), and a tool with no problem has no `problems` key, as svelte-check today.
4. **Given** svelte-check's existing tool-level failures, **When** mission-shell runs, **Then** its `problems` entries
   are the same strings as before the mission.

### Edge Cases

- A change under `apps/dashboard/fixtures/` (read by a Rust test and a TypeScript test) selects both the dashboard
  web suite and the cargo suite, which runs the dashboard server's Rust test in its scope. A change under
  `apps/desktop/ipc-fixtures/` (read by a Rust test of `studio-desktop` and a TypeScript test of the desktop package)
  selects the desktop suite and the cargo suite and, when the phase opted in, the `studio-desktop` leg; while
  `studio-desktop` is leg-only, without the opt-in the cargo suite is 2 naming that leg (FR-008, User Story 4
  scenario 5); before that, the cargo suite's run of the crate's tests covers the fixture.
- Whether `studio-desktop` is leg-only (it depends on `tauri` or `apps/desktop/package.json` exists, FR-008) is
  judged on the phase HEAD's tree for every run of a flow phase, and on its own tree in a hand run. A phase whose
  range makes the crate leg-only (for example 016 phase 3, which adds both) has worktrees on either side of the
  change, and all of them run the same set: the cargo suite leaves the crate out, and the `studio-desktop` leg, when
  opted in, runs it; where the worktree's own tree is not yet leg-only the leg skips `build:minimal` and the
  webkit2gtk check and runs cargo for the crate alone (FR-009, User Story 4 scenarios 12 and 13). For `red.sh` the
  phase HEAD is the red commit it records, so an early red commit may be judged differently by `red.sh` than by
  `tdd-check`, which re-runs it with its own HEAD's judgement, as for suite selection. The `e2e-faults` leg, when
  opted in, mirrors the `studio-desktop` leg there and still needs `xvfb-run` (FR-009, User Story 4 scenario 16).
- The reverse case, a phase whose HEAD is not leg-only while some of its worktrees are (a phase that removes the
  `tauri` dependency and `apps/desktop/package.json`), fails closed: the cargo suite builds the Tauri crate there
  without `build:minimal`, which is 2 (on base, unless 014 FR-016 accepts it). The rule is documented, and such a
  phase needs its own operator decision or a `tdd-exempt.md` (FR-008, User Story 4 scenario 15). No phase of 016 at
  its pin is in this case.
- A phase that opts in to the `studio-desktop` leg while the crate is not leg-only at its HEAD still runs the leg
  (FR-010), which is 2 when `build:minimal` cannot run (FR-009); the `studio-desktop` opt-in is never needed before
  the crate is leg-only. FR-020 still applies before then: a change to a file whose compilation depends on the
  `e2e-faults` feature needs the `e2e-faults` leg, whose prerequisites include `build:minimal`, so such a change is 2
  until the crate is leg-only (no leg can run it yet).
- A changed file of `studio-desktop` whose compilation depends on the `e2e-faults` feature (FR-020) is 2 unless the
  `e2e-faults` leg ran, whether or not the `studio-desktop` leg ran.
- A change to a shared input (root manifests, lockfile, `tooling/speckit/`, …) selects every path-selected suite as
  today. It never selects an opt-in leg by itself. A `desktop` or `dashboard-web` suite selected only through a
  shared input whose package is absent in that worktree is not run: it is logged and recorded in the run result as
  not run because its package is absent, it is never a pass, and it does not change the exit (FR-019).
- A `desktop` or `dashboard-web` suite selected by a path it owns while its package is absent in the worktree (for
  example on base) is 2, as for any absent suite root (014 US3-10), unless the absent-package rule (FR-012) counts it
  in `tdd-check`'s final-tests-on-base run.
- A `*.test.mjs` file under `apps/` stays with the `node` suite, which runs it as today; the desktop and dashboard web
  vitest legs never collect it. A changed path under `apps/desktop/e2e/` also selects `desktop` (for its typecheck);
  `apps/desktop/e2e/**` is not part of the package's test tree, so a typecheck diagnostic there is 2 (a diagnostic
  outside the test tree, FR-002).
- An opt-in that names a leg the runner does not know, or that is present for a phase that changes no desktop path,
  is reported: the first is 2; the second runs the leg and logs that no changed path required it.
- `STORY_TEST_ONLY` can never drop a leg the phase opted in to (014 FR-009 applies to opt-ins too).
- The integration leg's binaries are built with the same offline, locked, shared-target settings as the cargo suite
  so a worktree does not build cold.
- A hand run (no flow variables) runs every suite whose root is present; it runs an opt-in leg only when asked, and
  judges whether `studio-desktop` is leg-only by its own worktree's tree (FR-008).
- A desktop or dashboard test file outside the paths their suites run (for example a `*.test.ts` directly under the
  package root) stays `uncovered`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The test command MUST keep 014's exit contract (0 pass, 1 assertion failure with no unusable suite, 2
  unusable; the worst suite decides) for every new suite and leg.
- **FR-002**: There MUST be a `desktop` suite that owns `apps/desktop/**` except `apps/desktop/src-tauri/**`, runs
  the package's vitest Node project over every `apps/desktop/test/**/*.test.ts`, and runs the package's typecheck. It
  maps results as mission-shell's `logic` and svelte-check do (014 FR-003, FR-004): 1 only for failed assertions or
  test-located diagnostics outside the unresolved set, 2 for zero tests, a missing report, a report that could not be
  parsed, a tool exit code other than 0 or 1, a file-level error, a resolution error, an unhandled error, a tool that
  could not start, an unresolved-set diagnostic, or a diagnostic outside the package's test tree. One named
  exception applies to the desktop typecheck only (operator decision on PLAN-ARCHITECTURE-1-001, 2026-12-31): a
  diagnostic for an unresolved `@spec-kitty/*` module specifier located in a file under `packages/mission-ui/**`
  (016's typecheck tolerates these) is suppressed, never a cause of 1 or 2, and recorded in the run result with its
  file and code; every other diagnostic outside the test tree, in `packages/mission-ui/**` included, stays 2.
- **FR-003**: There MUST be a `dashboard-web` suite that owns `apps/dashboard/web/**` and runs, as separate tools of
  one suite, the package's typecheck, a unit leg (vitest, Node environment, `test/unit/**/*.test.ts`) and an
  integration leg (`test/integration/**/*.test.ts` with the package's integration config). Each tool maps as FR-002.
- **FR-004**: The integration leg MUST build `studio-dashboard` and `studio-stub` before running, in every worktree
  it runs in (a red commit, the base and the scaffold with the final tests overlaid, HEAD), with the cargo suite's
  offline, locked and shared-target settings; a build failure is 2 with its errors recorded. The package's integration
  config is `apps/dashboard/web/vitest.integration.config.ts` (017's name; the plan pins it). Whether an integration
  test file exists is judged in the worktree the leg runs in, after any overlay. When no
  `apps/dashboard/web/test/integration/**/*.test.ts` file exists, the leg MUST be skipped with a log line, MUST NOT
  build the binaries and MUST NOT make the run 2, whether or not the integration config exists and whether or not
  the package exists: zero integration tests collected for that reason is not 2 for this leg (unlike FR-002's zero
  tests), adds no problem entry (FR-013) and is no unusable signal for FR-012. Where `apps/dashboard/web` is absent,
  the leg adds no cause of 2 of its own; the suite's result is FR-019's not-run record or the absent-root 2 that
  FR-012 may count. This covers every run 017 T001 (c2) lists (User Story 3 scenario 3). When an integration test
  file exists and the config is absent, the leg MUST be 2. When an integration test file exists and the leg collects
  zero tests, the leg is 2 as FR-002 maps zero tests.
- **FR-005**: `apps/dashboard/web/test/e2e/**/*.spec.ts` MUST NOT be `uncovered`, MUST NOT be collected by either
  vitest leg, and MUST NOT run Playwright. It MUST be covered by the typecheck, with a log line that its runtime
  assertions did not run (as 014 FR-002 for mission-shell's dormant `unit` project).
- **FR-006**: `test_pathspec` MUST count every file under `apps/desktop/test/**` and `apps/dashboard/web/test/**`
  as a test file (helpers included, as `packages/mission-shell/test/**`), and the owning suite MUST cover them. In
  particular `test_pathspec` MUST match `apps/dashboard/web/test/integration/launcher.ts` (017 T001 (b), (c1); no
  entry matches it on `main`), so a red commit may change it and `tdd-check` overlays it from HEAD in the
  final-tests-on-base run; the tests pin that match.
- **FR-007**: `apps/dashboard/fixtures/**` (017's `apps/dashboard/fixtures/*.json` included) MUST have an owner
  that selects both `dashboard-web` and `cargo`, so a change to a shared fixture alone selects both readers; such a
  path is never unowned or `uncovered`, and the tests pin it for a `*.json` file there. `apps/desktop/ipc-fixtures/**`
  MUST select `desktop` and `cargo` (the cargo suite runs `studio-desktop`'s tests while the crate is in its scope;
  while the crate is leg-only, FR-008 makes the cargo suite 2 unless the `studio-desktop` leg ran) and, when the phase
  opted in, the `studio-desktop` leg.
- **FR-008**: The `cargo` suite's scope MUST be every workspace member except those that only an opt-in leg runs,
  whatever the root manifest's `default-members` says; `default-members` governs only a plain `cargo test` (operator
  answer to SPEC-2-01, 2026-12-31; this replaces triage 034's "scoped to default-members"). Whether a member is
  outside the scope follows a fact about that member, not a fixed name (operator answer to SPEC-2-01b, 2026-12-31).
  In this mission the only member that can be outside the scope is `studio-desktop`: it is **leg-only** (outside the
  scope, run only by the `studio-desktop` leg) when its package manifest declares a dependency on `tauri` or
  `apps/desktop/package.json` exists; otherwise it is in the scope and the cargo suite builds and tests it with no
  opt-in, as today. The tree whose fact decides (operator answer to SPEC-2-01c, 2026-12-31): in a flow run, the
  phase HEAD's tree decides, for every run of the phase (each red commit, the final tests on base and on the
  scaffold, and HEAD), so the cargo suite's scope and the legs that run are the same in every worktree of the
  phase, whatever that worktree's own tree says. The phase HEAD is the HEAD `tdd-check` checks, and for `red.sh` the
  red commit it records (the phase's HEAD when it runs), as for suite selection (014 FR-008); `tdd-check` re-runs
  each red commit with its own HEAD's judgement. A hand run (no flow variables, no phase) judges by its own
  worktree's tree. The reverse case (operator answer to SPEC-2-01d, 2026-12-31) fails closed: in a phase whose HEAD
  is not leg-only but some worktree of the phase is by its own tree (for example a phase that removes the `tauri`
  dependency and `apps/desktop/package.json`), the cargo suite builds and tests the crate in that worktree as in its
  scope, with no `build:minimal`, and a resulting build failure is 2 (in `tdd-check`'s final-tests-on-base run, 2
  unless 014 FR-016 accepts it); no rule turns it into 0 or 1. This is documented in `story-test.sh`'s header and
  `docs/development-workflow.md`, which say that such a phase needs its own operator decision or a `tdd-exempt.md`.
  `studio-core`, `studio-stub`, the dashboard server and
  016's `studio-workspace-check` are in the scope whether or not `default-members` lists them. How the runner reads
  the `tauri` dependency is for the plan to define; the tests MUST pin both conditions, and neither, on fixtures,
  and pin on a fixture phase that the phase HEAD's fact decides in a worktree whose own tree differs.
  Every other rule of the cargo suite (offline, locked, shared target directory, build errors from the compiler's
  JSON, failing binary attribution, overlaid files outside a built package as 2) MUST apply unchanged to this scope.
  When the range changes any input of a workspace member outside the scope (a test file, an overlaid test file, a
  non-test file such as its sources, its `Cargo.toml` or `build.rs`, or a file outside its directory that its tests
  read) and no leg that ran in this run built and tested that member, the cargo suite MUST be 2 with a log line naming
  the member and the leg that would run it (constitution VIII: a check that did not run is never a pass). The inputs
  outside a member's directory are named here: in this mission `apps/desktop/ipc-fixtures/**` is an input of
  `studio-desktop` (a Rust test of the crate reads it; constitution III), and FR-007 selects `cargo` for it.
- **FR-009**: There MUST be two opt-in cargo legs, never selected by paths alone:
  - `studio-desktop`: runs the desktop package's `build:minimal`, then builds `studio-stub` (offline, locked, in the
    cargo suite's shared target directory), then builds and tests the `studio-desktop` package under `xvfb-run`, as
    016's own desktop gate runs it (operator decision on PLAN-ARCHITECTURE-1-007, 2026-12-31). It is the only run of
    `studio-desktop` while the crate is leg-only (FR-008); before that, the cargo suite builds and tests the crate and
    a phase needs no opt-in for it. It MUST be 2 with the cause recorded when the system packages it needs
    (webkit2gtk) are absent, when `xvfb-run` is absent, when `build:minimal` fails, when the bundle it must produce
    is missing, or when the `studio-stub` build fails. In a flow-run worktree where the crate is leg-only at the
    phase HEAD but not in that worktree's own tree (the phase's base, or a red commit before the change that makes it
    leg-only), the leg MUST skip `build:minimal` and the webkit2gtk check, log that it skipped them and why, and
    still build `studio-stub`, require `xvfb-run` and build and test the `studio-desktop` package alone with cargo
    under it (operator answer to SPEC-2-01c, 2026-12-31). Compile errors of that run
    in `tdd-check`'s final-tests-on-base run are judged by 014 FR-016 as below; the plan MUST confirm that FR-016's
    conditions cover errors caused by the `tauri` dependency missing on base (for example overlaid Tauri tests that
    use `tauri`), and MUST state it if they do not.
  - `e2e-faults`: builds and runs the `studio-desktop` tests compiled with its `e2e-faults` feature under
    `xvfb-run`; 2 with the cause recorded when `xvfb-run` is absent or the leg's prerequisites (as for
    `studio-desktop`) are missing. In a flow-run worktree where the crate is leg-only at the phase HEAD but not in
    that worktree's own tree, it mirrors the `studio-desktop` leg (operator answer to SPEC-2-01e, 2026-12-31): it
    MUST skip `build:minimal` and the webkit2gtk check and log that it skipped them and why, MUST still require
    `xvfb-run` (2 with that cause when it is absent), and compile errors of that run in `tdd-check`'s
    final-tests-on-base run are judged by 014 FR-016 as below.
  Both legs map build errors and test failures as the cargo suite does, and 014 FR-016 applies to each in
  `tdd-check`'s final-tests-on-base run.
- **FR-010**: A phase MUST be able to opt in to each leg through a record committed in the phase, read identically
  by `red.sh` and every `tdd-check` run of that phase, and recorded in the run result. The mechanism MUST be stated
  in `story-test.sh`'s header and in `docs/development-workflow.md` in words 016 T031 can quote. An environment
  override MAY add a leg (014 FR-009) but MUST NOT remove one the phase opted in to.
- **FR-011**: In `tdd-check`'s final-tests-on-base run only, 014 FR-018 MUST extend to the `desktop` and
  `dashboard-web` vitest tools and typecheck with the same conditions as for mission-shell (`logic` and TS2307),
  candidates resolved TypeScript-style, a relative import of a file the scaffold adds included (for example a JSON
  fixture under `apps/dashboard/fixtures/`, 017 T001 (a): "modules or files").
- **FR-012**: In `tdd-check`'s final-tests-on-base run only, a `desktop` or `dashboard-web` suite that is 2 because
  its package root is absent on base MUST count as red (1) when all hold, and MUST stay 2 otherwise: the package
  root is absent at base and present at the scaffold and at HEAD; `reviews/phase-N/scaffold.sha` exists; in the
  final-tests-on-scaffold run that suite gives exit 1 with no unusable signal, where (i) every overlaid `*.test.ts`
  file that one of the suite's vitest legs collects has at least one failed assertion and no file-level error, and
  (ii) every other overlaid file of the suite (helpers under `test/**` and `test/e2e/**/*.spec.ts`) shows no
  typecheck diagnostic other than test-located diagnostics outside the unresolved set; and every other suite in the
  run gives 0 or 1 or is accepted by its own rule. A package is absent when its package manifest
  (`apps/desktop/package.json`, `apps/dashboard/web/package.json`) is absent, whatever else exists under its
  directory. `tdd-check` records the raw exit, counted exit and
  reason, as for FR-016 and FR-018. Red commits, the scaffold run and HEAD are not affected.
- **FR-013**: Every vitest tool (mission-shell `logic`, `desktop`, `dashboard-web` unit and integration) MUST record
  a problem entry (Key Entities) in its tool entry's `problems` array for each tool-level cause, and only for these
  (the closed list, each entry beginning with the text given): it collected no tests (`no tests ran`), it wrote no
  report (`no report`), it could not start (`could not start`), it exited with a code other than 0 or 1 (`tool exit
  <code>`, as svelte-check), or its report could not be parsed (`report could not be parsed`). Every other cause of 2
  in FR-002 (file-level error, resolution error, unhandled error, unresolved-set diagnostic, diagnostic outside the
  test tree) and every cause of 1 keeps its own record and adds no problem entry (#152). Exits do not change.
  svelte-check's entries do not change. The result-file schema is documented where 014 keeps it.
- **FR-014**: Spec 014 MUST be amended (FR-002, FR-005, FR-008, FR-018, US3-10 for FR-019's shared-input exception,
  and the data model) to name the new suites, legs, ownership, opt-in and counting rules; `story-config.yml`'s
  prose, `story-test.sh`'s header and `docs/development-workflow.md` MUST describe them.
- **FR-015**: No required CI job and no workflow file MAY be added or changed, and `pnpm test` and the meaning of
  any vitest config MUST NOT change. Every change under `tooling/speckit` MUST reach its synced copies (014 FR-013).
- **FR-016**: No new package dependency MAY be added without an operator gate; the tests use fixtures under
  `tooling/speckit/test/` that stand in for the apps' packages and stub the system tools the legs need.
- **FR-017**: The run result and logs MUST contain no absolute path (014 rule); a path outside the worktree is null.
- **FR-018**: The mission MUST record the 016 and 017 commits it was built against (re-pinned at tasks time) and
  list, per item of 016 T031 and 017 T001 (a, b, c1–c3), the requirement that meets it.
- **FR-019**: When a `desktop` or `dashboard-web` suite is selected only because the range changes a shared input
  (no changed path it owns) and its package is absent in that worktree (FR-012's definition), the suite MUST NOT run
  and MUST NOT be 2 for that reason: it is logged and recorded in the run result as not run, with the cause "package
  absent", and it does not count as a pass. The exit is decided by the suites that ran; if no suite is left to run,
  the run is an empty selection (014 US3-6, exit 2). A suite selected by any path it owns keeps 014 US3-10 (absent
  root is 2), subject to FR-012. A path that selects the suite through FR-007 counts as a path it owns for this rule
  (`apps/dashboard/fixtures/**` for `dashboard-web`, `apps/desktop/ipc-fixtures/**` for `desktop`), so a change there
  with the package absent is 2, subject to FR-012. This narrows 014 US3-10 for these two suites only (FR-014).
- **FR-020**: A file of `studio-desktop` whose compilation depends on the crate's `e2e-faults` feature is an input
  of the `e2e-faults` leg: a test target or source module compiled only with the feature, and any file holding code
  compiled only with it at item level (a gated function, impl, statement, attribute or guard). The recognition fails
  closed (operator decision on PLAN-SECURITY-1-003, 2026-12-31): at least every changed `.rs` file of the crate that
  mentions `e2e-faults`, in its content at the range's end or in the range's diff of it, is such an input. When the
  range changes such a file and the `e2e-faults` leg did not run in this run, the cargo suite MUST be 2 with a log
  line naming the file and the `e2e-faults` leg, even when the `studio-desktop` leg ran and gave 0 (constitution
  VIII). The plan defines the recognition; it MUST NOT depend on the phase's opt-in record, and the tests MUST pin it
  on fixtures for a feature-gated test target, a feature-gated source module, an item-level gate and each attribute
  shape the plan names.

### Key Entities

- **Suite**: as 014, with two new path-selected ids, `desktop` and `dashboard-web`, each with tools (typecheck, vitest
  legs) judged and recorded separately.
- **Opt-in leg**: a cargo run (`studio-desktop`, `e2e-faults`) that runs only when the phase opted in or an
  override adds it; has prerequisites whose absence is a recorded cause of 2.
- **Leg-only member**: a workspace member outside the cargo suite's scope, run only by an opt-in leg, by a fact
  about the member (FR-008); in this mission `studio-desktop` once it depends on `tauri` or the `apps/desktop`
  package manifest exists. The fact is read from the phase HEAD's tree for every run of a flow phase (so every
  worktree of the phase has the same scope and legs) and from the worktree's own tree in a hand run.
- **Phase opt-in record**: the committed per-phase statement of which legs the phase runs.
- **Problem entry**: one string in a tool entry's `problems` array, beginning with the fixed text of its cause
  (FR-013) and optionally followed by detail; the shape svelte-check records today, unchanged, now shared by every
  vitest tool. A tool with no problem has no `problems` key.
- **Not-run record**: the run result's record that a selected suite did not run and why (FR-019); never a pass.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For each new suite and leg, fixture runs give exit 0 for a green tree, 1 for an assertion failure and 2
  for each listed unusable cause, with no case misclassified (every case in User Stories 1–4 has a test).
- **SC-002**: A changed test file under `apps/desktop/test/**` or `apps/dashboard/web/test/**` is never `uncovered`
  when its suite is selected, and a changed file outside the paths a suite runs is still `uncovered`.
- **SC-003**: On `main` with no apps packages and no `default-members`, every run gives the same exit as before the
  mission, and every existing suite the same result-file entry apart from the new problem entries of vitest tools
  (FR-013); the only other additions are the not-run records of `desktop` and `dashboard-web` (FR-019). On `main`
  `studio-desktop` does not depend on `tauri` and `apps/desktop/package.json` is absent, so the crate is not leg-only
  (FR-008): the cargo suite builds and tests every member, `studio-desktop` included, as before, and a range that
  changes an input of `studio-desktop` is judged by that run with no opt-in.
- **SC-004**: The per-worktree cost of each new suite and leg is measured and recorded (the plan sets the target);
  a phase that changes no `apps/` path pays none of it for a package absent in its worktree (FR-019), and pays it
  for a present package only when it changes a shared input. No phase pays for an opt-in leg it did not opt in to.
- **SC-005**: The 016 T031 and 017 T001 checks can each be answered from the documented rules alone, item by item.
- **SC-006**: Zero new required CI jobs or workflow changes, and zero new package dependencies without a recorded
  operator gate (FR-016).

## Assumptions

- The apps' packages use the scripts 016 and 017 plan (`typecheck`, `test`, `test:integration`, `build:minimal`) and
  their vitest configs select the paths named above; the plan pins names against the re-pinned commits.
- The suite ids `desktop` and `dashboard-web` and the leg ids `studio-desktop` and `e2e-faults` are working names; the
  plan may rename them before 016 and 017 quote them. 016 T031 at its pin already names the legs `studio-desktop` and
  `e2e-faults` and stops 016 if they are offered differently, so a rename of a leg id needs a matching change in
  016's T031 before this mission lands.
- The Linux cloud session that designed this mission (probed 2026-12-31) has no `webkit2gtk-4.1` and has
  `xvfb-run`; the `studio-desktop` and `e2e-faults` legs are tested with stubbed prerequisites, and a real run of
  either leg is recorded as not run in the evidence of the phase that adds the legs (plan Phasing) and in research
  R7.
- Mission 032 lands first; its `mission-ui` suite and `BROWSER_SUITES` are taken as given when implementation starts.
- #220 stays out of scope; 016 and 017 never merge main during a run.
