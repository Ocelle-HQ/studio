---

description: "Task list for the desktop host, a Tauri 2 app over studio-core (Studio #20, #27)"
---

# Tasks: Desktop host, a Tauri 2 app over studio-core (Studio #20, #27)

**Input**: Design documents from `specs/016-desktop-host/` (spec.md with its plan-gate amendments, including the
F1 and O1 deferrals, plan.md with the operator decisions F1, F2, D1–D6 and O1, research.md R1–R22, data-model.md,
contracts/ipc.md, contracts/rust-api.md, contracts/ci.md, quickstart.md, reviews/plan/round-1, analysis-report.md),
and the operator's drift-main gate decisions G1 to G4 (recorded at 2af74bf, plan.md "Decisions at the drift-main
gate"; G3 concerns mission 017 only) with the drift fixes against `main` 36397b6 and the fixes of the fourth analysis
(cf2e7e5: I5, I7, I9, I10, I11, C4, C5, U4 to U8).

**Prerequisites** (research R1, spec Assumptions):

- Before phase 1 (T001): missions 005 (crate rename), 006 (`studio-core` follow-ups) and 014 (story-runner suites
  selected by changed paths, `specs/014-story-test-ts-suites`) are on `origin/main` and already in this branch.
- Before phase 3 (T031): op 034 (#225), the follow-up op to 014 (a governance-security op of the 014 lane), is on
  `origin/main` and already in this branch. It adds the `apps/*` vitest suites (desktop TypeScript, dashboard web), a
  cargo suite over every workspace member except an opt-in-only crate (Notes, "Story runner coverage"), an opt-in
  `studio-desktop` leg and an opt-in `e2e-faults` leg. At
  the drift-main gate (operator decision G1, recorded at 2af74bf) op 034 is not yet on `main`: phases 1 and 2 run now,
  and T031 keeps phase 3 from starting until op 034 is on `main` and in this branch.
- `main` is never merged into this branch during a run. A missing prerequisite stops the run at T001 or T031; bringing
  it into the branch is a step between runs.

Every path is the post-005 one (`crates/studio-core`, `crates/studio-stub`, `apps/desktop/src-tauri` as package
`studio-desktop`, `<project-root>/.studio-stub/fixtures`, `STUDIO_MISSION_STATUS_SERVICE`). Red and green evidence
follows 014's suite and selection model and, from phase 3, op 034's (Notes, "Story runner coverage").

**Tests**: required (class `cross-runtime-contract`, constitution VIII). Each phase starts with red tests committed
alone: Rust tests in the crate's `tests/` directory (never an inline `#[cfg(test)]` module alone), TypeScript tests
in `apps/desktop/test/` (vitest Node project), Node tests as `*.test.mjs`. Behaviour that Linux CI cannot run is
recorded as not run with its compile and unit evidence (quickstart §7, research R22).

**Organization**: seven phases, exactly the plan's Phases, each one unit of implementation and review. A phase
serves several user stories; each task carries the stories it serves. Tasks are profile-neutral: they assume
nothing about who implements a phase.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: the user story (spec.md) the task serves; a task that serves the whole phase carries every story of it
- Every task names its files and the FR / SC / decision it serves

## Rules that hold in every phase

- **Base, scaffold, red, green.** Each phase starts with `base.sh N`. Where the red tests need new public items, a
  **scaffold** commit adds them first (signatures, types, empty or neutral bodies, no test file) and is recorded with
  `scaffold.sh N`, so the red tests compile and fail on their assertions (`red.sh` records only exit 1; a compile
  error is exit 2). The red commit changes only paths matched by `test_pathspec` (and this feature directory) and is
  recorded with `red.sh N phase`. Green commits follow. `tdd-check.sh N` runs before the review.
- **Existing tests** are edited only mechanically (cfg gates, renamed paths, the moved workspace test); no test is
  removed, skipped or `#[ignore]`d.
- **References to the issue**: new code comments, the READMEs and `docs/ci.md` cite "Studio #20" (or "Studio #27"
  for the workspace items), never a bare issue number.
- **Pins** (research R4): every new Cargo and npm dependency is an exact pin of the newest stable release at least
  14 days old on its phase's date; the versions of plan.md "Technical Context" are the expected ones, and a newer
  eligible release is recorded with its date. `scripts/hygiene/cargo-pins.test.mjs` must still pass.
- **Hygiene** (constitution VII): no absolute user paths in fixtures, tests or evidence; scratch roots come from the
  tests' temp helpers; evidence under `specs/016-desktop-host/reviews/phase-N/` is redacted with
  `tooling/speckit/bin/redact-sandbox-paths.sh`. A check that did not run is reported as not run, never as passed.
- **Unchanged packages** (FR-023): no commit touches `packages/mission-ui` or `packages/mission-shell`.
  `tooling/speckit/governance/classes.json` is also unchanged (decision D3; the routing gap is #125).
- **Commits**: conventional, signed off (DCO), one red commit per phase (plus `fix-<round>` reds in review fixes).
  Phase 1 has a second red commit, T113's, added by the operator's decision phase-1-scope = (a); `red.sh` does not
  record it (T113 says why and what its red evidence is).

---

## Phase 1: Workspace and `Gate: rust` (Priority: P2) — User Story 7 (FR-017, FR-018, FR-019, FR-020, FR-022 part, #27)

**Goal**: the workspace builds on purpose: `default-members` without the desktop, the membership check out of
`studio-core`, `studio-core` checked warning-free for Windows and Apple silicon, and `Gate: rust` running all of it
pnpm-free within its budget.

**Independent test**: `cargo test -p studio-workspace-check --frozen` passes and fails when a member is removed, a
`[[bin]]` is added to a default member or the `studio-core` library stops compiling for either extra target (T113); the
exact `Gate: rust` command of contracts/ci.md passes; its seven plants fail as declared (quickstart §1).

### Preconditions, probe and scaffold

- [X] T001 [US7] Run `git fetch origin` and check the prerequisites on the fetched origin/main and on this branch's
  `HEAD`, each with `git ls-tree` / `git grep` against that ref: `crates/studio-core/Cargo.toml` exists and
  `crates/kitty-core` does not (005); `SupervisorPanicked` and the stream generation exist in `crates/studio-core/src`
  (006); `tooling/speckit/bin/story-suites.mjs` exists and `tooling/speckit/bin/story-test.sh` selects suites by changed
  paths (014). Note the fetched origin/main SHA for the phase-1 evidence (T015). Stop and report if any is missing on
  either ref. Do not merge `main` or origin/main: no repository file changes (research R1)
- [X] T002 [US7] Run `base.sh 1`. Then, with both targets added locally
  (`rustup target add x86_64-pc-windows-msvc aarch64-apple-darwin`), run the probe of research R15 for each target:
  `RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --keep-going --target <t>`, which builds
  every test file and the examples `studio-fake-service` and `leftover_parse`, and also the library of the
  dev-dependency `studio-stub` (`crates/studio-stub/src/lib.rs`; a path crate gets no `--cap-lints`, so its warnings
  fail the check; its `src/main.rs` is not built), and write
  `specs/016-desktop-host/reviews/phase-1/cross-target-probe.md` (redacted): every failing file (test file,
  `crates/studio-core/tests/common/` helper, example or `studio-stub` library file) with its cause; the files already
  gated on the phase base (`crates/studio-core/tests/supervision.rs` `#![cfg(unix)]`,
  `crates/studio-core/tests/host_exit.rs` `#![cfg(target_os = "linux")]`, and any other the probe finds); the list of
  test files, examples and `studio-stub` library files that become Linux-only (or `unix`-only); and the list that
  stays portable. T009 gates exactly the Linux-only list (FR-017, analysis U9)
- [X] T003 [US7] Scaffold commit (no test file): add `crates/studio-workspace-check/Cargo.toml` (`publish = false`,
  workspace edition and licence, no dependencies) with an empty `crates/studio-workspace-check/src/lib.rs` holding only
  a crate doc comment ("Workspace checks, Studio #27"), and add `"crates/studio-workspace-check"` to the root
  `Cargo.toml` `members`. Commit `chore(016): phase 1 scaffold — studio-workspace-check crate`, then run `scaffold.sh 1`
  (research R14)

### Red tests (one commit)

- [X] T004 [P] [US7] Move `crates/studio-core/tests/workspace.rs` to `crates/studio-workspace-check/tests/members.rs`
  with `git mv`, and update its expected members to exactly `studio-core`, `studio-stub`, `studio-desktop`,
  `studio-dashboard`, `studio-workspace-check` (and their paths); keep every assertion the file had (FR-018, SC-007)
- [X] T005 [P] [US7] Add `crates/studio-workspace-check/tests/release_outputs.rs`: run
  `cargo metadata --frozen --no-deps --format-version 1` (the cargo from `CARGO` or `PATH`), and assert that
  `workspace_default_members` equals exactly `crates/studio-core` and `apps/dashboard/server`, that `studio-desktop` is
  not among them, and that the `bin` targets of the default members are exactly the dashboard server's product binary
  (no stub, fake-service, test or desktop binary) (FR-019, SC-007, research R14)
- [X] T006 [US7] Commit T004–T005 alone, signed off: `test(016): phase 1 red — workspace members and release
  outputs`. Run `red.sh 1 phase`; it must report `"red":true` with `release_outputs` failing on the missing
  `default-members`

### Green

- [X] T007 [US7] In the root `Cargo.toml` set `default-members = ["crates/studio-core", "apps/dashboard/server"]`
  (FR-019, FR-020, research R3, R14)
- [X] T008 [P] [US7] In `rust-toolchain.toml` add `targets = ["x86_64-pc-windows-msvc", "aarch64-apple-darwin"]` with
  a comment citing Studio #20 (cross-target `check` only, no linker); confirm
  `scripts/hygiene/rust-toolchain.test.mjs` and `node scripts/hygiene` checks still pass (research R15)
- [X] T113 [US7] `crates/studio-core/src/supervisor/process.rs`: remove the `#[cfg(target_os = "linux")]` attribute on
  `ChildGuard::pgid()` so the method exists on every target, as its `pgid` field already does; no other line of the file
  changes and Linux behaviour is unchanged. Cause (`reviews/phase-1/cross-target-probe.md`): `Supervisor::probe_owner`
  (`crates/studio-core/src/supervisor/mod.rs`, mission 006) calls `guard.pgid()` on every target, so the `studio-core`
  library fails `E0599` for `x86_64-pc-windows-msvc` and `aarch64-apple-darwin`; `default_ownership_probe` already
  ignores the value off Linux. Operator decision phase-1-scope = (a): fixed in phase 1 (FR-017, research R15). A second
  red/green pair in phase 1, after the first pair (T004–T006 red at e397e0d, T007–T008 green):
  1. **Red**: add `crates/studio-workspace-check/tests/cross_target.rs` (no new dependency; the cargo from `CARGO` or
     `PATH`, as `release_outputs.rs` does): one test per target that runs `cargo check -p studio-core --lib --frozen
     --target <t>` with `RUSTFLAGS=-D warnings` (the flags of `Gate: rust`'s cross-target checks, so in the gate's
     target directory it reuses their artifacts) from the workspace root, and asserts exit 0, putting cargo's stderr in
     the failure message. A missing target is a failure whose message names `rust-toolchain.toml` and `rustup target
     add`, never a skip: the targets are part of the pinned toolchain since T008, and a check that did not run is not a
     pass (constitution VIII). If the nested cargo blocks on the outer run's build-directory lock, pass `--target-dir`
     under `CARGO_TARGET_TMPDIR` instead and say so in T015's evidence. Commit it alone, signed off, tests only:
     `test(016): phase 1 red — studio-core library for Windows and Apple silicon`.
  2. **Red evidence**, not recorded with `red.sh`: its label `phase` would replace the T006 line of
     `reviews/phase-1/red-commits` (and overwrite `red-phase.log`), and `fix-<round>` labels are kept for review
     rounds. At the red commit run `cargo test -p studio-workspace-check --test cross_target --frozen` and save the
     output, redacted, as `specs/016-desktop-host/reviews/phase-1/red-t113.log`: it must fail on assertions only
     (cargo exit 101, both tests failed), each failure showing `E0599` for `pgid` at
     `crates/studio-core/src/supervisor/mod.rs`. Its mechanical evidence beside that log is `tdd-check.sh 1`'s
     final-tests run on the scaffold commit (`scaffold.sha`, where the `E0599` still stands): `cross_target.rs` is
     listed among the failed test binaries of `reviews/phase-1/check-final-tests-on-scaffold.log`; it passes at HEAD.
     `tdd-check.sh 1`'s final-tests-on-base run does not judge it: that run is refused because the moved `members.rs`
     (T004) passes on the scaffold by construction (analysis I16, phase-1 review R1-01), a refusal the operator
     accepted at the phase-1 gate (`reviews/phase-1/operator-accepted.md`; relayed by orchestrator
     session_01PdRUzLLMTUsYhrGHpfXHck).
  3. **Green**: the attribute removal above, then the test passes; confirm `cargo test -p studio-core --frozen` and
     `cargo clippy -p studio-core --all-targets --frozen -- -D warnings` stay green on Linux. Commit
     `fix(016): studio-core ChildGuard::pgid on every target`, signed off, with `red-t113.log`.
  Prerequisites: T008 (the targets in `rust-toolchain.toml`). Paths: adds
  `crates/studio-workspace-check/tests/cross_target.rs` and `specs/016-desktop-host/reviews/phase-1/red-t113.log`;
  modifies `crates/studio-core/src/supervisor/process.rs`
- [X] T009 [US7] Gate the Unix-only helpers in `crates/studio-core/tests/common/` (`claims.rs` and the Linux-only
  helpers of `mod.rs`) with `#[cfg(target_os = "linux")]` or `#[cfg(unix)]` as each needs, and gate each test file of
  T002's Linux-only list with a file-level `#![cfg(...)]`; an example of that list keeps a `main` on every target (its
  body gated, with a `#[cfg(not(unix))]` stub `main`, because a file-level gate would remove `main`). `claims.rs` exists
  twice, byte for byte: `crates/studio-core/tests/common/claims.rs` and `crates/studio-core/examples/support/claims.rs`
  (the `studio-fake-service` example includes it with `#[path]`), and `crates/studio-core/tests/packaging.rs` fails when
  they differ. Either edit both copies identically, or leave both untouched and gate the two `mod claims;` sites
  (`crates/studio-core/tests/common/mod.rs` and `crates/studio-core/examples/studio-fake-service/main.rs`); either way
  `cargo test -p studio-core --test packaging --frozen` stays green. If T002 lists a `studio-stub` library file, gate
  its Unix-only items the same way (attributes only). Only attributes (and the stub `main`) change, no
  assertion (FR-017, research R15). T002's probe on the phase base stopped at the library's `E0599`, so its Linux-only
  list is the "Candidate lists for T009" of `reviews/phase-1/cross-target-probe.md` (taken with T113's change applied
  locally): after T113, re-run T002's probe command for both targets, confirm the list (and record any difference in
  T015's evidence), then gate. Prerequisites: T002, T113. Paths: modifies `crates/studio-core/tests/common/mod.rs`, both
  `claims.rs` copies or `crates/studio-core/examples/studio-fake-service/main.rs`, and the files of T002's Linux-only
  list (including `crates/studio-stub/src/lib.rs` only if T002 lists it)
- [X] T010 [US7] In `.github/workflows/ci.yml` set the `rust` job's gate step to the exact `Gate: rust` command of
  contracts/ci.md (fmt, the two `studio-core` cross-target checks, clippy and test with `--exclude studio-desktop`);
  the toolchain step installs both targets from `rust-toolchain.toml`; the job stays pnpm-free with no apt step
  (FR-017, FR-020, SC-006). Accepted interval (analysis U4): from this task until T047 adds the `desktop` gate in
  phase 3, no gate compiles, lints or tests `studio-desktop`; the crate is the existing empty placeholder until
  phase 3, and the interval lies inside this branch, never on `main`. T010 and T011 land in one commit: the hygiene
  gate's `scripts/gate-proof/gate-proof.test.mjs` requires the gate step to equal every plant's `ciCommand`, so a
  commit with only one of them leaves that gate red (analysis I7)
- [X] T011 [US7] In `gates/plants/rust/plant.json` change the three existing plants' `ciCommand` to that exact string,
  and add the four plants of contracts/ci.md: a workspace member missing from the expected list of
  `crates/studio-workspace-check/tests/members.rs` (the overlay edits that list, so the root `Cargo.toml` and
  `Cargo.lock` stay valid under `--frozen` and the check itself still runs; `plant_member_rust`), a `[[bin]]` added to a
  default member (`plant_release_bin_rust`), a Windows-only warning in `studio-core` (`plant_windows_rust`), a
  `studio-core` test file using `std::os::unix` without its `cfg` gate (`plant_unix_test_rust`); add the plant source
  files under `gates/plants/rust/`; commit together with T010, then run
  `node --test scripts/gate-proof/gate-proof.test.mjs` on that commit (FR-018, FR-020, analysis I7)
- [X] T012 [US7] Run the `Gate: rust` command and the rust gate's proof (clean run, then each of the seven plants,
  with the proof leg's runner, `docs/ci.md` "The proof leg (specs/027)"); every plant fails with its pattern. Run
  `node scripts/gate-proof.mjs coverage` (FR-018, FR-020)
- [X] T013 [P] [US7] In `README.md` (testing section) state which packages run in `Gate: unit-tests` and that any
  `apps/*` package with a `test` script joins it, and say that `unit-tests` is dormant (`gates/dormant.json`) until
  #9–#14, that `apps/desktop` joins it on its re-activation, and that until then `apps/desktop`'s tests run in CI
  only in the `desktop` gate, which the desktop host adds (phase 3, T047), so the README names that gate as one this
  mission adds, not as a CI run that exists today (principle VIII: neither a dormant gate nor a gate still to come is
  described as a current CI run) (FR-022 first half, US7-7, analysis I13, I15)
- [X] T014 [US7] Measure the rust job and its proof leg (clean run plus seven plants, at least three runs), with
  T113's `cross_target` test in its `cargo test` step, and note that test's own time; in
  `docs/ci.md` record the new rust gate command, the measured timings, the leg timeout re-sized to about 2× the
  measured p95 (and set it in `ci.yml`'s proof-leg matrix), and the "Rust caching" re-evaluation against the
  2-minute line with the numbers (contracts/ci.md, SC-006)
- [X] T015 [US7] Write `specs/016-desktop-host/reviews/phase-1/evidence.md` (redacted): the origin/main SHA and
  prerequisite checks of T001, quickstart §1 output (`cargo test -p studio-workspace-check`,
  `cargo build --release --frozen && ls target/release` listing with no stub, fake-service or desktop binary), both
  cross-target checks clean, T113's red commit SHA with `red-t113.log` and its green commit with the `cross_target`
  test passing, T009's confirmation of the Linux-only list, the packaging parity test of T009 green, the measured
  numbers of T014, the plant results of T012 (SC-006, SC-007)

**Checkpoint**: `Gate: rust` is the new command, green, inside its budget, and proven by seven plants.

---

## Phase 2: `studio-core` on Windows, `is_live`, stub scenarios (Priority: P2) — User Story 6, User Story 1, User Story 3 (FR-016, FR-024)

**Goal**: `studio-core` ends the whole service tree on Windows (Job Object) and resolves `PATHEXT`; a host can tell
a live stream from an ended one; the stub offers every scenario the host tests need, selected per project.

**Independent test**: `pathext`, `reap_actions`, the `is_live` case of `stream` and the stub scenario tests pass and
fail on the phase base; the Windows cross-target check is clean (quickstart §2).

### Preconditions and scaffold

- [X] T016 [US6] [US1] [US3] Run `units.sh --require-phase 1` (exit 0), then `base.sh 2`
- [X] T017 [US6] [US1] Scaffold commit (no test file), per contracts/rust-api.md: in
  `crates/studio-core/src/discovery.rs` add `#[doc(hidden)] pub fn pathext_resolve(dirs: &[PathBuf], name: &OsStr,
  pathext: Option<&OsStr>, is_regular_file: &dyn Fn(&Path) -> bool) -> Option<PathBuf>` returning `None`; in
  `crates/studio-core/src/supervisor/process.rs` add `#[doc(hidden)] pub enum OsKind`,
  `#[doc(hidden)] pub struct ReapActions` (its fields named after the decision table's actions) and `#[doc(hidden)] pub
  fn reap_actions(os: OsKind, leader_exited: bool, group_alive: bool) -> ReapActions` returning
  `ReapActions::default()`, and, because `supervisor::process` is `pub(crate)`, re-export the three from
  `crates/studio-core/src/supervisor/mod.rs` with `#[doc(hidden)] pub use process::{reap_actions, OsKind, ReapActions};`
  so the tests reach them as `studio_core::supervisor::{reap_actions, OsKind, ReapActions}`; in
  `crates/studio-core/src/sse.rs` add `pub fn is_live(&self) -> bool` on `ChangeStream` returning `false`. Commit
  `chore(016): phase 2 scaffold`, then `scaffold.sh 2`

### Red tests (one commit)

- [X] T018 [P] [US6] Add `crates/studio-core/tests/pathext.rs` (portable, runs on Linux): candidates are tried in
  `PATHEXT` order; a directory named like a candidate is skipped; a name that already has an extension is tried
  as-is first; an empty or absent `PATHEXT` uses `.COM;.EXE;.BAT;.CMD`; the first existing regular file across `dirs`
  wins; an injected `is_regular_file` over an in-memory file set (FR-016, contracts/rust-api.md)
- [X] T019 [P] [US6] Add `crates/studio-core/tests/reap_actions.rs`: the whole stop/finish decision table for each
  `OsKind` × `leader_exited` × `group_alive` (on Windows: terminate the job in `stop()` and in `finish()`, the "group
  still exists" probe from the job's active-process count; on Linux and macOS: today's actions unchanged)
  (FR-016)
- [X] T020 [P] [US1] Add to `crates/studio-core/tests/stream.rs` two cases through the public API: a stream opened with
  a 200 event-stream head is live before any item arrives (`is_live()` true); and `ContractClient::open_stream` against
  a closed loopback port returns a stream whose `is_live()` is false and whose first item is `StreamEvent::Unavailable`
  with `UnavailableReason::ConnectRefused` (a stream that ended at open; the constructor `ChangeStream::ended` is
  private) (FR-024, research R9 "open ok")
- [X] T021 [P] [US1] [US3] [US6] Add `crates/studio-stub/tests/scenarios.rs`: with only the project root and port
  passed (as the core launches it after `env_clear()`), the stub selects its scenario from
  `<project-root>/.studio-stub/fixtures`, for each scenario the host tests need: a malformed stream frame, malformed
  change data, a malformed read body, an unknown event kind, per-request sequencing (a malformed body on the first
  read, a valid one on the next), and pid-and-child (the stub writes its pid and forks a child that writes its own
  pid under the scratch root; with the scenario's optional serve delay it waits that long after writing both pid files
  before it accepts connections, so a test can act while the core is still `Starting`, T055; asserted: both pid files
  exist and a connection attempt is refused before the delay ends). Scratch roots from the tests' temp helpers
  (research R8)
- [X] T022 [US6] [US1] [US3] Commit T018–T021 alone, signed off: `test(016): phase 2 red — PATHEXT, reap table,
  is_live, stub scenarios`. Run `red.sh 2 phase`; it must report `"red":true`

### Green

- [X] T023 [US6] Implement `pathext_resolve` in `crates/studio-core/src/discovery.rs` (cfg-independent) and the
  Windows search that calls it with the real file check for a configured path or a `PATH` name without an
  extension; other OSes unchanged (FR-016)
- [X] T024 [US6] Add `windows-sys = "=0.101.0"` under `[target.'cfg(windows)'.dependencies]` in
  `crates/studio-core/Cargo.toml` with the features of contracts/rust-api.md (`Win32_Foundation`, `Win32_Security`,
  `Win32_System_JobObjects`, `Win32_System_Threading`, `Win32_System_Diagnostics_ToolHelp`); update `Cargo.lock`; record
  its publish date and every new transitive package's in `specs/016-desktop-host/reviews/phase-2/cargo-lock-ages.md`
  as evidence, and run `node scripts/supply-chain/check.mjs --online`, the active `supply-chain` gate that enforces
  the 14-day rule over every `Cargo.lock` crate (research R4, analysis I11)
- [X] T025 [US6] Implement `reap_actions` (pure) and make `stop()` and `finish()` in
  `crates/studio-core/src/supervisor/process.rs` follow it (FR-016)
- [X] T026 [US6] Implement the Windows Job Object in `crates/studio-core/src/supervisor/process.rs` (cfg(windows)):
  spawn the service with `CREATE_SUSPENDED`, create a Job Object with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`, assign
  the process, resume its main thread through a thread snapshot; the job handle is owned by the child guard (drop
  closes it); `stop()` terminates the job then waits for the leader; `finish()` terminates the job; the group-alive
  probe reads the job's active-process count. Linux and macOS spawn and kill paths unchanged (FR-016,
  contracts/rust-api.md)
- [X] T027 [P] [US1] Implement `ChangeStream::is_live` in `crates/studio-core/src/sse.rs`: true when opened with a 200
  event-stream head, false for a stream that ended at open (the ones the private `ChangeStream::ended` builds: a refused
  connection, a timeout, any non-stream answer) (FR-024)
- [X] T028 [P] [US1] [US3] [US6] Implement the stub scenarios of T021 in `crates/studio-stub/src/` (scenario files in
  the per-project fixtures directory, per-request sequencing, the pid-and-child scenario with its optional serve delay
  as test-only behaviour of a crate that is not a default member, FR-019) and document them in the stub's crate docs
  (research R8). `crates/studio-stub/src/lib.rs` is compiled as `studio-core`'s dev-dependency by `Gate: rust`'s two
  cross-target checks with warnings as errors, so the scenario code there stays portable and warning-free on
  `x86_64-pc-windows-msvc` and `aarch64-apple-darwin`: the pid files, the child (`std::process::Command`) and the
  serve delay (`tokio::time::sleep`) use portable APIs only; any Unix-only code (`std::os::unix`, signals) stays in
  `crates/studio-stub/src/main.rs` (not built by those checks) or is gated with `#[cfg(unix)]` together with every
  item only it uses, so no target reports an unused item; T030 confirms it with both checks (analysis U9).
  Prerequisites: T021, T022. Paths: modifies `crates/studio-stub/src/lib.rs` and, if needed,
  `crates/studio-stub/src/main.rs`
- [X] T029 [P] [US6] Add host guidance to `crates/studio-core/README.md` (contracts/rust-api.md): on macOS await
  `stop()` in the exit hook; on Windows the job ends the tree; a macOS GUI host should prefer
  `STUDIO_MISSION_STATUS_SERVICE` (minimal `PATH`); `ChangeStream::is_live` tells whether a reopen succeeded; the
  residual risk (Job Object runtime not run in CI)
- [X] T030 [US6] [US1] [US3] Run the `Gate: rust` command and write `specs/016-desktop-host/reviews/phase-2/evidence.md`
  (redacted): quickstart §2 output, both cross-target checks clean (the Job Object code compiles for Windows, and the
  `studio-stub` library with T028's scenarios compiles warning-free for both targets), and the
  not-run record: Job Object tree kill, suspended start and resume, `PATHEXT` on a real Windows system (FR-016,
  quickstart §7)

**Checkpoint**: `studio-core` is Windows-complete by compile proof and Linux unit tests; the stub serves every
scenario of phases 4 and 6.

---

## Phase 3: Desktop crate, `desktop` gate and the IPC contract (Priority: P1) — User Story 1, User Story 7 (FR-002–FR-007 wire, FR-006, FR-020, F2, D4)

**Goal**: `studio-desktop` is a Tauri 2 crate with its 13-command manifest; both sides of the IPC contract are typed
and pinned by one hand-written fixture directory; the required `desktop` gate compiles, lints and tests the crate,
including its macOS and Windows cross-target checks, inside measured budgets.

**Independent test**: `cargo test -p studio-desktop --test ipc_fixtures` and `pnpm --filter @ocelle/studio-desktop
test` pass, and a field added on one side fails one of them; the `desktop` gate command passes and its four phase-3
plants fail as declared (quickstart §3).

**Legs**: studio-desktop, e2e-faults

Why these legs (the line above is the one op 034's `legs.sh 3` reads; contracts/legs-record.md of op 034): op 034's
`studio-desktop` leg, because the phase adds the `tauri` dependency and `apps/desktop/package.json`, so the crate is
leg-only for every run of the phase, and it changes `apps/desktop/src-tauri/` and `apps/desktop/ipc-fixtures/`; op
034's `e2e-faults` leg, because `apps/desktop/src-tauri/Cargo.toml` declares the `e2e-faults` feature, which makes it
an `e2e-faults` input under op 034 (Notes, "Story runner coverage").

**Pre-base step (operator decision I19 = (b), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck).** Before
T031, and so before `base.sh 3` records phase 3's base, implementer-ivan makes one commit, signed off,
`chore(016): declare the e2e-faults feature on the placeholder desktop crate`, that adds only `[features]
e2e-faults = []` to `apps/desktop/src-tauri/Cargo.toml` (the placeholder crate of phase 2's end; no other line, no
`Cargo.lock` change). Phase 3's base then already declares the feature, so `tdd-check.sh 3`'s final-tests-on-base
run with `--features e2e-faults` is usable rather than refused (analysis I19; op 034 plan D10). It is not a numbered
task of this phase: the commit precedes `base.sh 3`, so it falls in phase 2's range (phase 2 ends at phase 3's base)
and outside the diff phase 3's review and `tdd-check.sh 3` judge; a ticked phase-3 task for it would record work that
phase 3's range does not contain. T033 keeps the feature and does not add it again (Notes, "Decision I19 = (b)").

### Preconditions, fixtures, dependencies and scaffold

- [ ] T031 [US1] [US7] Confirm that the pre-base commit of this phase (above; decision I19 = (b)) is in `HEAD` and that
  `apps/desktop/src-tauri/Cargo.toml` at `HEAD` declares `e2e-faults = []` under `[features]`; if not, stop and
  report. Run `units.sh --require-phase 2` (exit 0). Run `git fetch origin` and confirm that op 034 (#225,
  the follow-up op to 014) is on the fetched origin/main and in this branch's `HEAD` (Prerequisites; Notes, "Story
  runner coverage"): `tooling/speckit/bin/story-suites.mjs` selects the `apps/desktop` vitest suite for
  `apps/desktop/**` and runs every `apps/desktop/test/**/*.test.ts`; for the typecheck it never runs the package's
  `typecheck` script: it checks that script's text against its fixed pairs (`typecheck` = `node scripts/typecheck.mjs`
  with the argv `tsc --noEmit -p tsconfig.json --pretty false`; `typecheck:full` = `node scripts/typecheck.mjs --full`
  with the argv `tsc --noEmit -p tsconfig.full.json --pretty false`, the variant chosen by whether `src/main.ts`
  exists at the phase HEAD), runs that argv itself in `apps/desktop`, applies the `@spec-kitty/*` suppression itself,
  and checks with `tsc --showConfig` that the tsconfig covers every test file; the cargo
  suite tests every workspace member except an opt-in-only crate, and `studio-desktop` is opt-in-only once it depends
  on `tauri` or `apps/desktop/package.json` exists, judged on the phase HEAD's tree for every run of the phase (Notes,
  "Story runner coverage"); and it offers the opt-in `studio-desktop` leg (which builds `build:minimal` before cargo,
  with the webkit2gtk packages present) and the opt-in `e2e-faults` leg (`xvfb-run`). Confirm op 034's desktop
  typecheck precondition as landed (op 034 tasks "Re-pin record" and its T049 mapping): the two pairs above, character
  for character, against T035's script texts; `apps/desktop/tsconfig.json` (covers `src`, `test` and `e2e` without
  `src/main.ts`) and `apps/desktop/tsconfig.full.json` (extends it and adds `src/main.ts`) as the tsconfig names; and
  the suppression as T036's wrapper filters it. Confirm that this phase's section holds exactly one legs line, naming
  `studio-desktop` and `e2e-faults` and nothing else, which op 034's `legs.sh 3` (run by the orchestrator before the red
  commit, never by this task) records as `{"legs": ["e2e-faults", "studio-desktop"]}`. Check the run environment, where
  `red.sh` and `tdd-check.sh` run (analysis U14): `pkg-config --exists webkit2gtk-4.1` exits 0, `xvfb-run` is on
  `PATH` and `llvm-rc --version` runs; record with `dpkg-query -W` the versions of the desktop packages installed in
  this session (the operator's choice: installed in-session only, outside this branch, and installed again after a
  container restart), expected `libwebkit2gtk-4.1-dev 2.52.6-0ubuntu0.24.04.2`, `libayatana-appindicator3-dev
  0.5.93-1build3`, `librsvg2-dev 2.58.0+dfsg-1ubuntu0.1`, `xvfb 2:21.1.12-1ubuntu1.9` and `llvm 1:18.0-59~exp2`; a
  different installed version is recorded as found, not a stop; a missing package or a failing check stops the phase
  and is reported, so that the packages are installed again (no task installs them, and no repository file records an
  install). Record in
  `specs/016-desktop-host/reviews/phase-3/story-runner.md` op 034's commit on origin/main, the scope rule as op 034
  states it, the typecheck pairs, tsconfig names and suppression as confirmed above, the environment check and the
  package versions, that `apps/desktop/scripts/typecheck.mjs`
  matches no path of `test_pathspec` in `.specify/extensions/story/story-config.yml` (so T036's scaffold may carry it;
  Notes, "Decision OQ-1"; if it does match, stop and report), and how a phase opts in to each leg, as op
  034's `story-test.sh` header and `docs/development-workflow.md` state it. If op 034 is missing from either ref, or
  offers the scope rule, the typecheck pairs or tsconfig names, or either leg differently from this list, stop and
  report: the change is under `tooling/speckit/` (class governance-security), owned by the 014 lane, and bringing it
  into this branch is a step between runs, never a merge in this run. Then run `base.sh 3`
- [ ] T032 [US1] Hand-write `apps/desktop/ipc-fixtures/` from contracts/ipc.md "Fixtures", one directory per message
  kind and one JSON file per case: the request directories (`req-open-project` key and location, `req-list-folders`
  a location and `""`, `req-copy-text`, `req-open-link`, `req-read` one per `ReadOp` including one number and one
  boolean parameter, `req-subscribe` scoped, scoped with cursor, unscoped, empty mission, cursor without mission,
  `req-unsubscribe`, `req-stream-reset`, `req-connection`), the result directories (`platform`, `open-outcome` four
  arms, `projects-listing` with `project`, `unavailable` and `ok: false`, `folders-listing` with a parent, at a root
  and `ok: false`, `copy-text`, `subscribe-result` id and stale, `connection-result` null and stale, `read-ok`,
  `read-refusal`, `read-unavailable` three values, `read-stale`, `state` first message and each cause,
  `change-status-transition`, `change-mission-lifecycle`, `change-log-truncated`, `change-refused` including
  `cursor_without_mission`, `change-resync`, `app-project-opened`), `invalid/request/` (unknown field, missing field,
  wrong `op`, a number where the op declares a string) and `invalid/result/` (unknown field, missing field, wrong
  kind, `log-truncated` with a string cursor, `stale` with `ok: true`). The `data` of every change fixture equals an
  event example of `contracts/fixtures/mission-status.examples.json`; locations are opaque relative strings; integers
  below 2^53. Commit alone, before either side's types: `test(016): phase 3 IPC fixtures` (FR-006, research R5)
- [ ] T033 [US1] [US7] Add the Rust dependencies, exact pins (plan.md "Technical Context", research R4): root
  `Cargo.toml` `[workspace.dependencies]` `tauri =2.13.0`, `tauri-build =2.8.0`, `tauri-plugin-dialog =2.9.0`,
  `tauri-plugin-clipboard-manager =2.5.0`, `tauri-plugin-opener =2.7.3`, `url` (the version Tauri resolves, if
  eligible); `apps/desktop/src-tauri/Cargo.toml` uses them, has `tauri` with feature `test` as a dev-dependency,
  `studio-core` as a dependency, and keeps the `[features] e2e-faults = []` (off by default) that the pre-base commit
  added (decision I19 = (b)); it does not add the feature again. Update `Cargo.lock` and write
  `specs/016-desktop-host/reviews/phase-3/cargo-lock-ages.md`: every new `Cargo.lock` package with its publish date,
  each at least 14 days old, as evidence; the enforcement is the active `supply-chain` gate, so run
  `node scripts/supply-chain/check.mjs --online` and record that it passes (research R4, analysis I11)
- [ ] T035 [US1] [US7] Add the npm side: `apps/desktop/package.json`, private, with the scripts `build`,
  `build:minimal`, `typecheck`, `typecheck:full`, `test`; `typecheck` is exactly `node scripts/typecheck.mjs` and
  `typecheck:full` exactly `node scripts/typecheck.mjs --full` (op 034's desktop suite checks these texts against its
  fixed pairs and runs the paired `tsc` argv itself; operator-approved precondition, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; the wrapper itself is
  added by T036's scaffold commit, Notes, "Decision OQ-1"), the package name `@ocelle/studio-desktop`,
  `@tauri-apps/api 2.13.0`, `@tauri-apps/cli 2.13.0`, and the workspace's Vite, vitest, TypeScript and Svelte plugin
  versions, with `svelte`, where the package names it, at the root pin of `package.json`
  (`packages/mission-shell/test/logic/svelte-pin.test.ts` requires a single svelte version in `pnpm-lock.yaml`, op 018,
  triage 033), and `@moes-media/mission-shell` and `@moes-media/mission-ui` as workspace dependencies for types.
  `pnpm-workspace.yaml` is unchanged: its `apps/*` entry already includes `apps/desktop`. Update `pnpm-lock.yaml`
  frozen-installable, still with one svelte version (research R2, R4)
- [ ] T036 [US1] [US7] Scaffold commit in `apps/desktop/src-tauri/` and `apps/desktop/scripts/typecheck.mjs`
  (no test file; T033 and T035 go in it; the typecheck wrapper complete, below): in `apps/desktop/src-tauri/`,
  `build.rs` (`tauri_build` with the app manifest listing exactly the 13 commands of contracts/ipc.md),
  `tauri.conf.json` (product name, version from the crate, window `main` with its title, `frontendDist` `../dist`,
  `bundle.icon` listing the three icon files below, no CSP yet), the app icons (analysis U10), committed, not
  generated at build time: `icons/icon.png` (RGBA PNG, the window icon `generate_context!` reads on Linux and
  macOS), `icons/icon.ico` (the Windows resource `tauri_build` builds and the window icon on Windows) and
  `icons/icon.icns` (the macOS bundle of T073), one project-made placeholder image (for example produced once with
  `pnpm --filter @ocelle/studio-desktop exec tauri icon` from a plain square, keeping only these three files), with
  `icons/README.md` stating their origin and that they are project-made under the repository's Apache-2.0 licence
  (Studio #20), `src/main.rs` calling `build_app`, `src/lib.rs` with `pub fn build_app<R: Runtime>(builder:
  tauri::Builder<R>) -> tauri::Builder<R>` registering the 13 commands with `generate_handler!` (phase 3 has no
  `deps` parameter, so none is left unused; phase 4's scaffold T052 adds `deps` with the seams that use it),
  `src/commands.rs` with the 13 command signatures of contracts/ipc.md and `unimplemented!("Studio #20: phase 4")`
  bodies, and `src/wire.rs`, declared `pub mod wire;` in `src/lib.rs` so that the integration test
  `tests/ipc_fixtures.rs` imports it as `studio_desktop::wire`, with every wire type of contracts/ipc.md (fields and
  `serde` derives, but without the wire attributes: no `rename_all`, `tag`, `deny_unknown_fields`) and the two public
  request mappings that T037's request half calls, with neutral bodies (analysis U15): `pub fn read_pairs(op: ReadOp,
  params: serde_json::Value) -> Result<ReadPairs, WireError>`, where `ReadPairs` is the owned form of
  `studio_core::ReadRequest` (`operation_id`, `path` and `query` as owned string pairs, with `pub fn as_request(&self)
  -> studio_core::ReadRequest<'_>` or an equivalent borrow the test can assert on) and `WireError` a public error type
  holding a message, body `Err` with the message `Studio #20: phase 3`; and `pub fn stream_scope(scope: &ScopeWire) ->
  Result<studio_core::StreamScope, studio_core::StreamOpenError>`, body `Ok(studio_core::StreamScope::All)`. These
  signatures are the ones T037 calls and T042 fills in; a signature T042 needs to change is changed in the scaffold
  before the red commit, never in the red commit. The command stubs keep the parameter names of
  contracts/ipc.md exactly (Tauri derives the IPC argument keys from them, so they are never renamed or prefixed
  with `_`), and each body uses its parameters before the `unimplemented!`, for example
  `let _ = (session, op, params);`, so `unused_variables` stays quiet under the `desktop` gate's `-D warnings`
  (cross-target checks and clippy) and in T034's probe; no `allow` attribute is added. T066 replaces the bodies
  (analysis I14). In `apps/desktop/`: `index.html` (module script
  `src/entry.ts`, no `lang`, no `<title>`), `vite.config.ts` (mode `minimal` aliases `src/entry.ts` to
  `src/minimal.ts`, the default mode to `src/main.ts`), `vitest.config.ts` (Node project over `test/`),
  `tsconfig.json` (covers `src`, `test` and `e2e`, without `src/main.ts`) and `tsconfig.full.json` (extends
  `tsconfig.json` and adds `src/main.ts`; it must not fail while `src/main.ts` is absent in phases 3 and 4, so it
  lifts `tsconfig.json`'s exclusion of the file rather than naming it in `files`) (operator-approved op 034
  precondition, contracts/ci.md), `scripts/typecheck.mjs` (the complete wrapper, not a neutral body, so that the
  package's `typecheck` script resolves from the first commit that has `package.json`; op 034's desktop suite does
  not run the wrapper: it checks the script text against its fixed pair, then runs the same `tsc` argv and the same
  suppression itself, on the scaffold and at the red commit, so the wrapper and the runner must agree exactly;
  operator decision OQ-1 = (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; per
  contracts/ci.md: without arguments it runs `tsc --noEmit -p tsconfig.json --pretty false` (`typecheck`), with
  `--full` it runs `tsc --noEmit -p tsconfig.full.json --pretty false` (`typecheck:full`), both from `apps/desktop`; it
  filters exactly one kind of diagnostic, an unresolved `@spec-kitty/*` module specifier in a diagnostic located in
  `packages/mission-ui/**`, and every other diagnostic, in an `apps/desktop` file or elsewhere, is printed and fails the
  run; it is not a test file under `test_pathspec`, so `scaffold.sh` accepts it in the scaffold — T031 confirms this
  against op 034's `test_pathspec`), `src/minimal.ts` (mounts nothing), `src/client/wire.ts` (the wire types; encoder
  functions throwing `Error('Studio #20: phase 3')`) and `src/client/decode.ts` (decoder functions throwing the
  same). Commit
  `chore(016): phase 3 scaffold — desktop crate and web entry`, then `scaffold.sh 3`. Prerequisites: T032, T033,
  T035. Paths: adds `apps/desktop/src-tauri/build.rs`, `apps/desktop/src-tauri/tauri.conf.json`,
  `apps/desktop/src-tauri/icons/icon.png`, `apps/desktop/src-tauri/icons/icon.ico`,
  `apps/desktop/src-tauri/icons/icon.icns`, `apps/desktop/src-tauri/icons/README.md`,
  `apps/desktop/src-tauri/src/lib.rs`, `apps/desktop/src-tauri/src/commands.rs`, `apps/desktop/src-tauri/src/wire.rs`,
  `apps/desktop/index.html`, `apps/desktop/vite.config.ts`, `apps/desktop/vitest.config.ts`,
  `apps/desktop/tsconfig.json`, `apps/desktop/tsconfig.full.json`, `apps/desktop/scripts/typecheck.mjs`,
  `apps/desktop/src/minimal.ts`,
  `apps/desktop/src/client/wire.ts`,
  `apps/desktop/src/client/decode.ts`; modifies `apps/desktop/src-tauri/src/main.rs`

- [ ] T034 [US7] Cross-target feasibility probe (decision D4), after T036's scaffold commit so that it covers
  `build.rs` (`tauri_build`, which for a Windows target builds a Windows resource from `icons/icon.ico`),
  `tauri.conf.json`, the app icons and `generate_context!`, not only the dependency tree (analysis U10): run
  `pnpm --filter @ocelle/studio-desktop build:minimal` (the context reads `frontendDist` `../dist`), then
  `RUSTFLAGS='-D warnings' cargo check -p studio-desktop --release --frozen --target x86_64-pc-windows-msvc` and
  `--target aarch64-apple-darwin` on Linux, and record the result in
  `specs/016-desktop-host/reviews/phase-3/cross-target-probe.md` (redacted), including which Windows resource
  compiler the `x86_64-pc-windows-msvc` check used for `icons/icon.ico` and its version (`llvm-rc` from the apt package
  `llvm`, the one T046 installs in CI; analysis U13). A warning or error in this repository's code (the command stubs,
  `build.rs`, `src/lib.rs`, `src/wire.rs`, the web entry) is not a D4 finding: fix it in a commit of its own before the
  red commit (no test file; the scaffold `scaffold.sh` recorded stays the phase's scaffold) and re-run the probe
  (analysis I14). Only a failure that this repository's code cannot fix (Tauri or a dependency not checking for the
  target on Linux, a missing target SDK or tool other than the resource compiler) is reported: then stop before the
  red commit, and the operator decides (plan.md D4). Prerequisites: T036. Paths: adds
  `specs/016-desktop-host/reviews/phase-3/cross-target-probe.md`; modifies the files of a lint fix, if any, under
  `apps/desktop/`

### Red tests (one commit)

- [ ] T037 [P] [US1] Add `apps/desktop/src-tauri/tests/ipc_fixtures.rs` (reads `apps/desktop/ipc-fixtures/` in place,
  located from the crate's manifest directory): for requests, deserialize each file with the request types and assert
  the resulting `ReadRequest` (through `studio_desktop::wire::read_pairs`), `StreamScope` or open error (through
  `studio_desktop::wire::stream_scope`) or argument struct, calling only the signatures T036's scaffold declares; for
  results, serialize a value built in Rust and
  compare canonical JSON with the file; every `invalid/request/` file is rejected; a fixture file not covered by this
  side (all but `invalid/result/`) and a directory with no case fail the test (FR-006, contracts/ipc.md "Fixtures")
- [ ] T038 [P] [US1] Add `apps/desktop/test/ipc-fixtures.test.ts`: for requests, encode a typed value and compare
  canonical JSON with the file; for results, decode the file into the port or `mission-ui` type, assert the value and
  re-encode it; every `invalid/result/` file is rejected; the same coverage rule as T037 for this side (FR-006)
- [ ] T039 [P] [US1] Add `apps/desktop/test/contract-events.test.ts`: the `data` of every change fixture equals an
  event example of `contracts/fixtures/mission-status.examples.json`, and the per-kind decoder accepts every event
  example of that file (contracts/ipc.md "Fixtures")
- [ ] T040 [P] [US1] Add `apps/desktop/test/index-html.test.ts`: `index.html` has `lang="en"` and a `<title>` equal
  to the main window's title in `src-tauri/tauri.conf.json` (constitution IV, quickstart §3)
- [ ] T041 [US1] Commit T037–T040 alone, signed off: `test(016): phase 3 red — IPC contract both sides`. Before
  `red.sh`, confirm again that `pkg-config --exists webkit2gtk-4.1` exits 0 and `xvfb-run` is on `PATH` (the packages
  T031 recorded are installed in-session only; after a container restart they are missing until installed again:
  stop and report). With the phase's legs (`studio-desktop` and `e2e-faults`, the phase's legs line, recorded by the
  orchestrator's `legs.sh 3` before this commit) in place, run `red.sh 3 phase`; it must report `"red":true`, with the
  cargo leg failing on `ipc_fixtures` assertions and the `apps/desktop` vitest suite failing on assertions (the
  scaffold's encoders and decoders throw `Studio #20: phase 3`), never on a missing module or package (exit 2). Op
  034's desktop suite also typechecks here: it checks the `typecheck` script text against its fixed pair and runs
  `tsc --noEmit -p tsconfig.json --pretty false` itself with the `@spec-kitty/*` suppression (the same argv and
  suppression as T036's wrapper; Notes, "Decision OQ-1"); the typecheck must be clean or show only test-located
  diagnostics

### Green

- [ ] T042 [US1] Complete `apps/desktop/src-tauri/src/wire.rs` per contracts/ipc.md: camelCase field names,
  `deny_unknown_fields` on every request type, the tagged result and Channel message enums (`ReadResultWire`,
  `ChannelMessage`, `AppMessage`, `OpenOutcome`), the `params` encoding and the bodies of the scaffold's mappings
  `read_pairs` (to `ReadRequest`) and `stream_scope` (to `StreamScope` or `StreamOpenError`, per contracts/ipc.md
  "Scope mapping") (FR-002–FR-006)
- [ ] T043 [US1] Implement `apps/desktop/src/client/wire.ts` (types, encoder) and `apps/desktop/src/client/decode.ts`
  (decoder: unknown or missing fields rejected, a failure is malformed; change `data` checked against the port's
  `Change` shape for its kind), with the listing types checked against `mission-ui`'s `ProjectEntry` and `FolderEntry`
  through type-only imports (FR-002–FR-006, research R5)
- [ ] T044 [US7] Probe the `mission-ui` types for `specs/016-desktop-host/reviews/phase-3/evidence.md`: with T043's
  decoder in place, run `pnpm --filter @ocelle/studio-desktop typecheck` (T036's wrapper) and confirm that
  `ProjectEntry` and `FolderEntry` resolve fully (no suppressed `@spec-kitty/*` diagnostic stands between the decoder
  and either type), and record the run and the result there (research R2, F1). The wrapper itself is T036's (Notes,
  "Decision OQ-1"); this task changes no file outside the evidence. Prerequisites: T036, T043. Paths: modifies
  `specs/016-desktop-host/reviews/phase-3/evidence.md`
- [ ] T045 [P] [US1] Give `apps/desktop/index.html` `lang="en"` and the window's `<title>`
- [ ] T046 [P] [US7] Add `.github/actions/desktop-env/action.yml` per contracts/ci.md: the pinned toolchain,
  `Swatinem/rust-cache` pinned to a 40-hex SHA with `shared-key: desktop`, `cache-all-crates: false`,
  `save-if: github.ref == 'refs/heads/main'`; the apt list `libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`,
  `librsvg2-dev`, `xvfb`, `llvm` (it provides `llvm-rc`, the Windows resource compiler `tauri_build` needs for
  `icons/icon.ico` in the `x86_64-pc-windows-msvc` cross-target check; analysis U13; the action checks that
  `llvm-rc --version` runs after the install) (checked against `ubuntu-24.04` and `ubuntu-22.04` names); with input
  `e2e: 'true'` also
  `webkit2gtk-driver` and `cargo install --locked tauri-driver --version 2.2.0`; `cargo fetch --locked`; the frozen pnpm
  install through `./.github/actions/node` unless input `node` is `'false'` (default `'true'`; the proof leg sets
  `'false'` because its own node step installs) (F2, research R3)
- [ ] T047 [US7] In `.github/workflows/ci.yml` add the `desktop` job (job id = gate id, one `id: gate` step running the
  phase-3 `desktop` `ciCommand` of contracts/ci.md: its final form with `typecheck` in place of `typecheck:full`,
  without the `exit_paths` line (`tests/exit_paths.rs` arrives in phase 4, T060, and cargo fails when `--test` names a
  missing target; T074 adds it, analysis I12) and without the last `node --test` line;
  `uses: ./.github/actions/desktop-env`, initial timeout 20 min). Add `desktop` to the proof-leg matrix's `gate` list
  and an `include` entry with `gate: desktop`, `timeout: 60` (initial),
  `pnpm: 'true'`, `fetch: ''`, `install: 'true'`, `jobs: 1` and `deadline_ms: ''`: since 028 every entry sets `jobs` and
  `deadline_ms`, and `scripts/gate-proof/gate-proof.test.mjs` requires `jobs: 1` and `deadline_ms: ''` for every gate
  but `hygiene`, so the desktop leg stays serial (its clean run and plants one after another over the shared cache, F2).
  Make the toolchain and fetch steps' conditions `matrix.gate == 'rust' || matrix.gate == 'desktop'` and add the
  `desktop-env` step `if: matrix.gate == 'desktop'` with `node: 'false'`; let `all` need `desktop`. No commit of its
  own: T047 and T048 land in one commit, because the hygiene gate's `scripts/gate-proof/gate-proof.test.mjs` requires
  the gate jobs, the matrix gates and the plant directories to match, and fails while `gates/plants/desktop/` is
  missing (T048 runs it; FR-020, F2, D4, analysis I7)
- [ ] T048 [US7] Add `gates/plants/desktop/plant.json` (every `ciCommand` equal to the gate step's, the phase-3
  command of T047 without the `exit_paths` line) with the four phase-3 plants of contracts/ci.md and their sources: a
  field added to one side's wire type (`plant_wire_field_desktop`), a clippy warning (`plant_clippy_desktop`), a
  Windows-only warning (`plant_windows_desktop`), a decoder output type no longer matching `ProjectEntry`
  (`plant_types_desktop`). Commit it
  together with T047 (`ci(016): desktop gate, proof leg and plants`), then on that commit run
  `node --test scripts/gate-proof/gate-proof.test.mjs` (passes), `node scripts/gate-proof.mjs coverage` and the gate's
  proof (FR-020, analysis I7). Prerequisites: T046, T047. Paths: adds `gates/plants/desktop/plant.json` and the four
  plant sources under `gates/plants/desktop/`
- [ ] T049 [US7] Measure the `desktop` gate (cold and with the cache; its phase-3 command, without `exit_paths`), its
  proof leg (clean run plus four plants) and the compressed size of the `desktop` cache entry (at least three runs); in
  `docs/ci.md` add the gate to the gate table, its budget and the leg's (each about 2× the measured p95, also set as
  the job and leg timeouts in `ci.yml`),
  restate "Normal PR completion" on the `proof (desktop)` path, and add to "Rust caching" the `desktop` shared cache,
  its size, its share of the 10 GB quota and the rationale (F2 option A, contracts/ci.md)
- [ ] T109 [US7] Re-measure the rust gate in `docs/ci.md` and `.github/workflows/ci.yml` after the lockfile grew:
  `Cargo.lock` now holds phase 2's `windows-sys` tree and phase 3's Tauri tree, and the rust job and its proof leg
  both run `cargo fetch --locked` over the whole lockfile. Measure the rust job and its proof leg (clean run plus
  seven plants, at least three runs) with T014's method; record the numbers in `docs/ci.md` beside T014's and restate
  the "Rust caching" line with them; re-size the leg timeout to about 2× the measured p95 in `ci.yml` if it moved. If
  the job's p95 passes its 5-minute budget, stop and report (SC-006; plan.md "Performance Goals"). A later phase that
  changes `Cargo.lock` repeats this measurement in its evidence task (SC-006, contracts/ci.md, analysis C5).
  Prerequisites: T033, T049. Paths: modifies `docs/ci.md`, and `.github/workflows/ci.yml` only if the leg timeout
  moves
- [ ] T110 [P] [US7] Ignore the built web entry for local lint runs in `eslint.config.mjs` and `.gitignore`: add
  `'apps/desktop/dist/**'` to the top-level `ignores` of `eslint.config.mjs` and `apps/desktop/dist/` to `.gitignore`
  (beside `apps/desktop/src-tauri/gen/`), each with a comment that it is the `build:minimal` and `build` output
  (ESLint does not read `.gitignore`, so a local `pnpm lint` after a build would lint the built files; CI's `eslint`
  job builds nothing) (analysis U6). Prerequisites: T036. Paths: modifies `eslint.config.mjs`, `.gitignore`
- [ ] T114 [P] [US7] Tighten `plant_release_bin_rust`'s fail pattern in `gates/plants/rust/plant.json` (phase-1 review
  R1-04): the pattern `plant_release_bin_rust` also matches cargo's own progress line for the planted bin target
  (`Running unittests src/bin/plant_release_bin_rust.rs`), so any later failure of the `cargo test` step would count
  as this plant's. Set its `expectFailPattern` to a text that only the failing assertion of
  `crates/studio-workspace-check/tests/release_outputs.rs` (`default_members_build_only_the_dashboard_server_binary`,
  "bin targets of the default members") prints, `("studio-core", "plant_release_bin_rust")`, after confirming from a
  planted run's output that this exact text appears in that assertion's message and in no cargo progress line; if it
  does not, take the shortest text of that assertion's message that does and record why. Change no overlay, plant
  source or test. contracts/ci.md's plant row carries the pattern. Then run the rust gate's proof (`node
  scripts/gate-proof.mjs leg --gate rust --jobs 1`: clean run plus seven plants, every plant failing with its pattern,
  `plant_release_bin_rust` `matched: true`), `node --test scripts/gate-proof/gate-proof.test.mjs` and
  `node scripts/gate-proof.mjs coverage`, and record the results in phase 3's evidence (T050). Prerequisites: T031.
  Paths: modifies `gates/plants/rust/plant.json`
- [ ] T115 [US7] Measure the `rust` job in CI and re-evaluate Rust caching in `docs/ci.md` (phase-1 review R1-05; the
  "no target cache" decision of T014 was recorded on local numbers, the CI job time being an estimate): from the CI
  runs of this branch's pushed commits that ran the `rust` job and its proof leg (read with `gh run list` and
  `gh run view`, read-only; at least three runs where available), record each job's and leg's time, the job's p95 and
  the run IDs in `docs/ci.md` in place of the estimate ("about 2 to 2.5 minutes"), and re-evaluate "Rust caching"
  against the job's 5-minute budget and the section's own revisit line (CI p95 past 3 minutes), with the numbers. Do
  not add a cache in this task: if the numbers call for one, or the job's CI p95 passes its 5-minute budget, stop and
  put the choice to the operator. If no CI run of the `rust` job exists for this branch when T050 runs, record this
  task as not run in phase 3's evidence, and run it in the evidence task of the first later phase (T076, T091, T100,
  T108) after such a run exists; T108 records it as not run if none exists by then (SC-006, contracts/ci.md).
  Prerequisites: T109. Paths: modifies `docs/ci.md`
- [ ] T116 [P] [US7] `crates/studio-stub/src/lib.rs`: refactor `start_pid_and_child` to async I/O (operator decision
  Sonar = (a), relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; SonarCloud rust:S7493 and rust:S7487 on #127):
  the removal of the stale child pid file and the stub pid file write use `tokio::fs`, the pid child starts with
  `tokio::process::Command`, and the poll reads the child pid file through `tokio::fs`. Keep the behaviour: the same
  argument, null stdio, the child returned and never waited for (no `kill_on_drop`, so it lives until something ends
  the process tree), the 5 s deadline (`CHILD_PID_WAIT`) with the kill and reap of the child on failure, and errors
  that name no path (only the file names and the I/O error kind). Enable the `tokio` features this needs (`fs`,
  `process`) in `crates/studio-stub/Cargo.toml` only, not in the workspace entry; update `crates/studio-stub/src/main.rs`
  only if the returned child type requires it. The library stays warning-free for both cross-target checks. No new
  red test: no behaviour changes, and `crates/studio-stub/tests/scenarios.rs` (the pid-and-child scenario among
  them) stays green unchanged. Commit it in phase 3's green stage, after T041, signed off, `refactor(016): studio-stub
  pid child over tokio fs and process`. Evidence in T050: `cargo test -p studio-stub --test scenarios --frozen`
  passing, the `Gate: rust` command of contracts/ci.md passing, and the SonarCloud analysis of #127 after this commit
  is pushed showing neither rust:S7493 nor rust:S7487 on `crates/studio-stub/src/lib.rs` (read-only; if no analysis
  has run for a pushed commit holding T116 when T050 runs, record it as not run). Prerequisites: T041. Paths: modifies
  `crates/studio-stub/src/lib.rs`, `crates/studio-stub/Cargo.toml` and, if needed, `crates/studio-stub/src/main.rs`
- [ ] T050 [US1] [US7] Complete `specs/016-desktop-host/reviews/phase-3/evidence.md` (redacted): quickstart §3 output,
  the exact phase-3 gate command of T047 passing (without the `exit_paths` line, which T074 adds), `pnpm lint` (the
  active `eslint` gate, over every new `apps/desktop` `.ts` and `.mjs` file) passing after `build:minimal`, the plant
  results, the numbers of T049 and T109, the rust proof with T114's pattern, T115's CI numbers or its not-run record,
  T116's evidence (the `studio-stub` scenarios, `Gate: rust`, the SonarCloud re-run or its not-run record), the
  run environment as T031 recorded it (`pkg-config --exists webkit2gtk-4.1` and the desktop package versions
  installed in this session, re-checked on the day T050 runs), links to the age list and the `supply-chain` run
  (T033) and the probe (T034)

**Checkpoint**: the IPC contract is pinned in both directions; `desktop` is a required, proven gate.

---

## Phase 4: Native host (Priority: P1) — User Stories 1–6 (FR-001 native side, FR-002–FR-007, FR-009, FR-011–FR-016, FR-024; D1, D2, D5, D6)

**Goal**: the native side serves the webview: sessions, commands, supervised subscriptions with the FR-024
lifecycle, the native menu with Retry, zoom and Open Folder…, the `NativeUi` seam (link confirmation, clipboard,
folder missing, About, licence files), recent projects with last-seen data, folders, the exit coordinator, CSP,
navigation and exact capabilities.

**Independent test**: `xvfb-run -a cargo test -p studio-desktop --frozen` and the `exit_paths` run with
`e2e-faults` pass, and each fails on the phase base (quickstart §4).

**Legs**: studio-desktop, e2e-faults

Why these legs (the line above is the one op 034's `legs.sh 4` reads): the phase changes the crate's sources and
tests, adds `tests/exit_paths.rs` (compiled only with `e2e-faults`) and `src/faults.rs`, and changes `src/lib.rs`
(the release guard, T072) and `tauri.conf.json`.

### Preconditions and scaffold

- [ ] T051 [US1] [US2] [US3] [US4] [US5] [US6] Run `units.sh --require-phase 3` (exit 0), then `base.sh 4`
- [ ] T052 [US1] [US2] [US3] [US4] [US5] [US6] Scaffold commit (no test file), in `apps/desktop/src-tauri/src/`:
  `session.rs` (`SessionManager`, `ProjectSession`, the session seam the menu and exit use; bodies `unimplemented!` or
  neutral), `stream.rs` (`ChangeSource` trait, `StreamTimings`, `SubscriptionTask`, the supervisor entry), `menu.rs`
  (the item table type, `MenuAction`, `handle_menu` returning a no-op action), `native.rs` (`NativeUi` async trait,
  `LinkPrompt`, `AboutText`, `BundledFile`, `OpenError`), `link.rs` (parse function returning a refusal),
  `navigation.rs` (predicate returning `true`), `recent.rs`, `folders.rs`, `exit.rs` (`ExitCoordinator`), `faults.rs`
  (empty, `#[cfg(feature = "e2e-faults")]`); `apps/desktop/src-tauri/capabilities/main.json` with `windows: ["main"]`
  and no permission; `build_app` takes its seams as `deps`. Commit `chore(016): phase 4 scaffold — native host modules`,
  then `scaffold.sh 4`

### Red tests (one commit)

- [ ] T053 [P] [US1] [US3] [US6] Add test helpers in `apps/desktop/src-tauri/tests/common/mod.rs`: the
  `mock_builder()` app through `build_app`, recording Channels, a scripted `ChangeSource`, a recording `NativeUi`, a
  recording session seam, fixture projects under a scratch root with stub scenarios (phase 2), and the stub binary
  locator (research R12). Stub scenario counting (phase-2 review R1-02; Notes): every request that passes the stub's
  guard consumes a scenario step, also when a fixture or example selection header then decides the answer, so a
  helper or test that mixes selection headers with a scenario sequence counts those requests when it places the
  steps
- [ ] T054 [P] [US1] Add `apps/desktop/src-tauri/tests/stream_lifecycle.rs` over the scripted source (research R9): one
  test per `UnavailableReason` (`Status`, `ConnectRefused`, `Dropped`, `Idle`, `MalformedFrame`, `MalformedData`,
  `FrameTooLarge`, `BodyTooLarge`, `Timeout`), a generation change, a diagnostic (nothing delivered), a declared refusal
  at start and on reopen (one `refused`, then ended), each `StreamOpenError` (`EmptyMission` opens unscoped,
  `CursorWithoutMission` one `refused` 400, `NotReady` and `ContractMismatch` wait for `Ready`), a non-JSON refusal body
  (end without refusal), a quiet unscoped reopen (live, no item, one `resync`), a reopen failing repeatedly (one
  `resync`; backoff 250 ms → 5 s steady, data-model.md `SubscriptionTask.backoff_step` reset only after a change or 30 s
  live), a malformed event at a fixed position (bounded reopen rate), a reset interleaved with in-flight changes and
  with an outage (data-model.md `SubscriptionTask.epoch`, `SubscriptionTask.last_cursor`), cursor rules after
  `log-truncated`, a task panic (reopens with one `resync`), the first-message rule and the `connected` state before
  `resync`. Each fails if the subscription closes, a change after the resume point is lost or repeated, or the `resync`
  is missing; change `data` reaches the Channel unchanged. Also: `studio_unsubscribe` ends the subscription task and
  drops its upstream stream (the scripted `ChangeSource` records the drop), and the Channel receives nothing after it,
  including for a change the source yields after the unsubscribe (spec Edge Cases; FR-004, FR-024, SC-010)
- [ ] T055 [P] [US3] [US1] Add `apps/desktop/src-tauri/tests/session.rs`: concurrent opens leave one live core and the
  loser answers `superseded` (data-model.md `SessionManager.id`); over the real stub, ten switches leave exactly one
  service process (SC-008 process half); open over the pid-and-child scenario then `studio_close_project` leaves zero
  stub and child processes (US3-2, FR-009); a stale `session` gets the stale answers of contracts/ipc.md for
  `studio_read`, `studio_subscribe`, `studio_connection`; a panicking read answers `transport` and every other command
  its declared panic answer (research R20); a read body near the 16 MiB cap round-trips and a malformed body answers
  `transport` (FR-003, SC-010); state messages carry a session-wide `seq` and a new one only on change (data-model.md
  `SessionManager.seq`, `SessionManager.current_state`); a project opened while the stub answers is listed with its
  stored `Project`, and one opened while the service is missing is listed without `project` (D2, data-model.md
  `RecentProjects.entries`); a missing folder calls `show_folder_missing` once, starts no core and answers
  `folder-missing`; Retry calls `retry()` when degraded and restarts the core after `SupervisorPanicked` (data-model.md
  `SessionManager.core`, FR-012). Also (analysis C3, E1): opening one folder through two non-canonical paths (a `..`
  segment and a symlink under the scratch root) gives the same session root and one recent entry with one `key`
  (data-model.md `SessionManager.root`, canonical); over the real stub, the same project opened twice in a row leaves
  exactly one stub process; a folder over the stub that is not a Spec Kitty project (no `.kittify/`, no `kitty-specs/`,
  no stub scenario, so the stub serves its default workspace fixtures, research R8) answers `opened` (contracts/ipc.md
  `OpenOutcome`: `failed` only for an unknown key or an unreadable location; data-model.md "SessionManager" Open), and
  `studio_read` of `getProject` answers `{ ok: true, value }` (contracts/ipc.md `ReadResultWire`, row "`Answer` 200,
  body JSON"), never a panic answer and no crash; the stub has no notion of a non-project folder, so a real service's
  refusal of it maps through the row "declared problem status, body JSON" (`refusal`), tested with the other rows of
  that mapping. Quit during the core's start-up (spec Edge Cases; analysis U4): `Core::start` only spawns the
  supervisor and returns, and discovery, launch and the contract check run after the open has answered, so over the
  pid-and-child scenario with its serve delay (T021) the test waits for the open's `opened` answer and for both pid
  files, checks that the session's state is still the start-up one (the core still `Starting`, no `connected` state
  message yet), issues stop-all, and asserts zero stub and child processes once it returns. Timings (analysis U11):
  the scenario's serve delay is 5 s; the test's own wait for the `opened` answer and both pid files is bounded at 2 s
  (it fails, never sleeps on, if they are not there by then); the session keeps the default `Timings` of
  `crates/studio-core/src/client.rs` (`start_timeout` 10 s, one budget for every launch attempt of a start), so the
  delay lies well above the test's wait and well below the core's start-up wait: the core is still `Starting`, not
  `Degraded`, when stop-all is issued. The session lock: an open
  of a second project that is still waiting for the first session's `stop()` when stop-all is issued is waited for
  under the session lock, and the session it started is stopped too, again leaving zero stub and child processes
  (FR-009, FR-015). Every test here that drives a stub scenario sequence counts each request that passes the stub's
  guard, including requests answered through a fixture or example header (Notes, "Stub scenario counting")
- [ ] T056 [P] [US4] [US5] Add `apps/desktop/src-tauri/tests/seams.rs` over the recording `NativeUi`: link decline opens
  nothing; confirm opens the serialised URL exactly once; the prompt shows the ASCII host on its own line then the full
  URL (data-model.md `LinkPrompt.host_ascii`, `LinkPrompt.url`); userinfo shows the real host; a bidi override, a
  control character, an unparsable href and every scheme but `http`, `https`, `mailto` never reach the dialog; a very
  long URL is shown whole (FR-013, SC-011); `studio_copy_text` answers `copied` and `manual` (US4-1); About text has the
  app name (the product name of `tauri.conf.json`), the crate version, `Apache-2.0`, the Notices pointer and the
  fallback line when the third-party notices are absent (data-model.md `AboutText.name`, `AboutText.version`,
  `AboutText.licence`, `AboutText.notices_pointer`, `AboutText.third_party_fallback`; FR-014, SC-009, D6); each
  `BundledFile` (`Licence`, `Notice`, `ThirdPartyNotices`) resolves inside the resource directory and its bytes equal
  the repository's `LICENSE`, `NOTICE` and notices, against `tauri.conf.json`'s resource list (US5-2, research R22)
- [ ] T057 [P] [US3] Add `apps/desktop/src-tauri/tests/folders.rs`, one test per rule of research R13 over a scratch
  tree: `""` resolves to the home directory; a leading `parent` entry except at a root; sub-directories only, sorted by
  name; unreadable ones skipped; `valid` for `.kittify/` plus `kitty-specs/`; the answered `location` is canonical; an
  unreadable location fails; and `recent.rs`: at most 10 entries, newest first, version 1, atomic write, an invalid
  store makes the listing fail and leaves the file, a missing folder is listed `unavailable` (data-model.md
  `RecentProjects.entries`, `RecentProjects.version`; FR-013, US3-5, US3-6)
- [ ] T058 [P] [US2] [US5] [US3] Add `apps/desktop/src-tauri/tests/menu.rs`: per OS from the one table, each item's
  submenu, label, mnemonic (Linux, Windows) and accelerator of research R18; Third-party notices absent when the notices
  file is not bundled; Retry enabled only while a session is open and degraded, recomputed on every state change; each
  action over the seams (Open Folder… → `pick_folder`, a chosen folder opened natively and announced as
  `AppMessage project-opened`, cancel changes nothing; About and the licence items → `NativeUi`; Quit → exit path); Zoom
  In, Zoom Out, Actual Size set the zoom factor (1.1× steps, bounded 0.5–3.0, Actual Size 1.0) over the mock runtime
  (data-model.md `NativeMenu`; FR-012, FR-014, SC-009, D1, D5)
- [ ] T059 [P] [US6] Add `apps/desktop/src-tauri/tests/exit.rs` over the mock runtime and the recording session seam:
  `ExitRequested` (prevented once, stop all, then exit), `RunEvent::Exit` without a prior `ExitRequested` (blocks on
  stop-all, 10 s bound), a signal and menu Quit each await every stop before exit; a second `ExitRequested` while
  exiting is not prevented (data-model.md `ExitCoordinator.exiting`; FR-015, FR-016). Also (spec Edge Cases): with a
  `NativeUi` call left unanswered by the recording `NativeUi` (`pick_folder`, `confirm_open_link`, `show_about`, one
  test each), `ExitRequested` still stops every session and exits within the 10 s bound; with the recording session seam
  reporting an open still in progress, the exit waits for it and stops the session it started before exit
- [ ] T060 [P] [US6] Add `apps/desktop/src-tauri/tests/exit_paths.rs` (`#![cfg(feature = "e2e-faults")]`): launch the
  built binary under `xvfb-run` with `STUDIO_DESKTOP_E2E_OPEN` on a fixture project over the stub's pid-and-child
  scenario and `STUDIO_MISSION_STATUS_SERVICE` set to the built stub; one test each for menu Quit
  (`STUDIO_DESKTOP_E2E_ACTION=quit-menu`), last-window close (`close-window`), `SIGTERM` and `SIGINT`; each asserts zero
  stub and child processes after exit (FR-015, SC-004, research R19); a scenario sequence counts every request that
  passes the stub's guard (Notes, "Stub scenario counting")
- [ ] T061 [P] [US1] Add `apps/desktop/src-tauri/tests/csp.rs` (parses the shipped `tauri.conf.json`: `connect-src`
  exactly `ipc: http://ipc.localhost`, `form-action`, `base-uri`, `object-src` `'none'`, no `http:`, `https:`, `ws:`,
  `wss:`, `*` or other host; `freezePrototype: true`; no `dangerousDisableAssetCspModification`) and
  `apps/desktop/src-tauri/tests/navigation.rs` (the predicate allows `tauri://localhost` and `http://tauri.localhost`
  and refuses http, https, mailto, file, data, javascript and other hosts; new windows are denied) (FR-007, FR-013,
  SC-002 CSP half, research R6)
- [ ] T062 [P] [US1] Add `apps/desktop/src-tauri/tests/capabilities.rs` (the `build.rs` manifest list, the
  `generate_handler!` list and the contracts/ipc.md table are equal; `apps/desktop/src-tauri/capabilities/main.json`
  grants exactly the 13 permissions to window `main`, no `remote`, no `core:event:*`, `core:window:*`, `core:webview:*`,
  dialog, clipboard or opener permission), `apps/desktop/src-tauri/tests/no_event_emit.rs` (scans
  `apps/desktop/src-tauri/src` for `emit`, `emit_to`, `emit_filter`, `Emitter`) and
  `apps/desktop/src-tauri/tests/release_features.rs` (`e2e-faults` is not in `default`) (FR-007, research R7, R10)
- [ ] T063 [US1] [US2] [US3] [US4] [US5] [US6] Commit T053–T062 alone, signed off: `test(016): phase 4 red — native
  host`. With the `studio-desktop` and `e2e-faults` legs opted in as T031 recorded, run `red.sh 4 phase`; it must
  report `"red":true`, and its log must show `exit_paths` run under `e2e-faults` and failing on assertions (Notes,
  "`exit_paths` red evidence")

### Green

- [ ] T064 [US3] [US1] Implement `apps/desktop/src-tauri/src/session.rs` (data-model.md "SessionManager and
  ProjectSession"; research R20): one async mutex over open, close and exit; the ticket and `superseded`; open = stop
  and await the previous session, folder check, `Core::start` with `CoreConfig::discovery` replaced only under
  `e2e-faults`, record the recent entry, answer `opened`; close; the `seq` and `current_state` rules; on each transition
  to `connected` read `getProject` once and store it in the recent entry, and store every 200 `getProject` read of the
  current session (data-model.md `SessionManager.id`, `SessionManager.root` — the canonical path of the opened folder,
  never logged or put in an error text —, `.seq`, `.current_state`, `.core`, `.subscriptions`, `.connections`); stop-all
  takes the same lock, so an open in progress is stopped after it answers, and a session whose core is still
  `Starting` (the open has answered; discovery, launch or the contract check still running) is stopped through
  `stop()`, which ends any process already launched (spec Edge Cases; FR-009, FR-012, FR-015, D2)
- [ ] T065 [US1] Implement `apps/desktop/src-tauri/src/stream.rs` (data-model.md "SubscriptionTask"; research R9): the
  `ChangeSource` production wrapper over `studio_core::Core`, the state machine, `is_live` as open ok, the ready wait,
  backoff with `StreamTimings`, one `resync` per outage, epochs and `studio_stream_reset`, cursor rules, the
  panic-catching supervisor holding the Channel; `studio_unsubscribe` aborts the task and drops its upstream stream
  (data-model.md `SubscriptionTask.epoch`, `.last_cursor`, `.backoff_step`, `.outage`; FR-024)
- [ ] T066 [US1] [US3] [US4] Implement the 13 commands in `apps/desktop/src-tauri/src/commands.rs` per contracts/ipc.md
  (arguments, answers, stale session, the `ReadOutcome` and `StreamOpenError` mappings), with panic containment to the
  declared answers (research R20); `studio_open_project`, `studio_open_link` and menu handlers async, never blocking the
  main thread (FR-002–FR-005, FR-013)
- [ ] T067 [P] [US3] Implement `apps/desktop/src-tauri/src/recent.rs` (`recent-projects.json` in `app_data_dir`,
  data-model.md `RecentProjects.version`, `RecentProjects.entries`; `key` a hash of the canonical path, never logged)
  and `apps/desktop/src-tauri/src/folders.rs` (research R13) (FR-013, D2)
- [ ] T068 [P] [US4] [US5] Implement `apps/desktop/src-tauri/src/link.rs` (WHATWG parsing with `url`, refusals, and the
  prompt: `LinkPrompt.host_ascii` the ASCII (punycode) host, `LinkPrompt.url` the serialised URL shown whole) and
  `apps/desktop/src-tauri/src/native.rs` (production `NativeUi`: dialogs through `tauri-plugin-dialog`'s callback API
  completing a `oneshot`, `tauri-plugin-opener`, `tauri-plugin-clipboard-manager`; `open_bundled` from the resource
  directory for `BundledFile::Licence`, `Notice` and `ThirdPartyNotices`; `AboutText` per D6: `AboutText.name` the
  product name, `AboutText.version` the crate version, `AboutText.licence` `"Apache-2.0"`, `AboutText.notices_pointer`
  the line pointing to the Notices item, `AboutText.third_party_fallback` the source-distribution line when the notices
  file is not bundled) (data-model.md "NativeUi seam"; FR-013, FR-014, research R12)
- [ ] T069 [P] [US2] [US5] [US3] Implement `apps/desktop/src-tauri/src/menu.rs` from one table per OS with
  `handle_menu(id, &state) -> MenuAction` pure, Retry's enabled state recomputed on every state change, zoom through the
  main webview's `set_zoom` (data-model.md "NativeMenu"), Open Folder… per R13 announcing on the `studio_app_events`
  Channel (FR-012, FR-014, D1, D5, research R18)
- [ ] T070 [P] [US6] Implement `apps/desktop/src-tauri/src/exit.rs` (data-model.md "ExitCoordinator":
  `ExitCoordinator.exiting`, `ExitCoordinator.stopped`; `ExitRequested`, `RunEvent::Exit` with the 10 s bound, SIGTERM
  and SIGINT through a signal task, menu Quit; a pending `NativeUi` call never blocks the exit sequence) and wire it in
  `build_app`'s run loop (spec Edge Cases; FR-015, research R19)
- [ ] T071 [US1] Set `app.security` in `apps/desktop/src-tauri/tauri.conf.json` (CSP of research R6,
  `freezePrototype: true`), implement `apps/desktop/src-tauri/src/navigation.rs` and build the main window with its
  `on_navigation` predicate and a new-window handler that denies every request; set
  `apps/desktop/src-tauri/capabilities/main.json` to exactly the 13 permissions (FR-007, FR-013, research R6, R7)
- [ ] T072 [US1] [US6] Implement `apps/desktop/src-tauri/src/faults.rs` under `e2e-faults` only
  (`STUDIO_DESKTOP_E2E_FAULT=supervisor-panic` through a panicking `Discovery`, `STUDIO_DESKTOP_E2E_OPEN`,
  `STUDIO_DESKTOP_E2E_ACTION=quit-menu | close-window` dispatched through `handle_menu` and the window API once
  `connected`) and add the release guard `#[cfg(all(feature = "e2e-faults", not(debug_assertions)))]
  compile_error!("e2e-faults must not be enabled in a release build");` to `apps/desktop/src-tauri/src/lib.rs`
  (research R10)
- [ ] T073 [US5] After T071 (same file), in `apps/desktop/src-tauri/tauri.conf.json` add the bundle resources
  `LICENSE`, `NOTICE` and the third-party notices file when present (#3), and the bundle targets (AppImage, `.dmg`,
  NSIS) (FR-014, FR-021)
- [ ] T074 [US1] [US6] Add the six phase-4 plants of contracts/ci.md to `gates/plants/desktop/plant.json` with their
  sources: an added `connect-src` origin (`plant_csp_desktop`), an added capability permission
  (`plant_capability_desktop`), an `emit` call (`plant_emit_desktop`), the navigation predicate widened to any
  `https:` URL (`plant_navigation_desktop`), `e2e-faults` in `default` (pattern `e2e-faults must not be enabled in a
  release build`), a clippy warning inside `#[cfg(feature = "e2e-faults")]` code (`plant_faults_clippy_desktop`). In
  the same commit, insert `&& xvfb-run -a cargo test -p studio-desktop --features e2e-faults --frozen --test exit_paths`
  after the `xvfb-run -a cargo test -p studio-desktop --frozen` line of the `desktop` gate's `ciCommand`, in the gate
  step of `.github/workflows/ci.yml` and in every entry of `gates/plants/desktop/plant.json` alike (the hygiene
  gate's `gate-proof.test.mjs` requires them equal; contracts/ci.md "How it grows", analysis I12). On that commit run
  `node --test scripts/gate-proof/gate-proof.test.mjs`, the gate's proof (every plant, old and new, still fails with
  its pattern) and `node scripts/gate-proof.mjs coverage`. Prerequisites: T060, T070, T071, T072. Paths: modifies
  `.github/workflows/ci.yml`, `gates/plants/desktop/plant.json`; adds the six plant sources under
  `gates/plants/desktop/`
- [ ] T075 [US1] [US6] Re-measure the `desktop` gate and leg (ten plants now, and the `exit_paths` line T074 added)
  and update their budgets and timeouts in `docs/ci.md` and `ci.yml` (about 2× the measured p95; contracts/ci.md
  "Budgets")
- [ ] T076 [US1] [US2] [US3] [US4] [US5] [US6] Write `specs/016-desktop-host/reviews/phase-4/evidence.md` (redacted):
  quickstart §4 output, the exact gate command passing, `pnpm lint` passing, plant results, numbers, and the not-run
  record: keyboard runs on the OS About, link-confirmation, folder-picker and folder-missing dialogs; keyboard operation
  of the native menu; the macOS exit hook and Windows session end at run time (FR-013, FR-014, FR-016, quickstart §7)

**Checkpoint**: the native host is complete and gated; everything but the webview's rendering is tested on Linux.

---

## Phase 5: Web adapter and host wiring (Priority: P1) — User Stories 1–4 (FR-001 web side, FR-002–FR-005, FR-009–FR-011, FR-013, FR-024)

**Goal**: the web entry implements `MissionStatusClient` over the IPC, keeps one mounted shell with `setClient` on
switches, applies reason-specific degraded copy before any degraded state, records history and refocus, and
implements the desktop `ShellHost` members.

**Independent test**: `pnpm --filter @ocelle/studio-desktop typecheck:full` and `test` pass; the real `tauri-client.ts`
runs over a scripted transport fed from `ipc-fixtures`; no test imports the shell's run-time entry (quickstart §5).

**Legs**: studio-desktop

Why this leg (the line above is the one op 034's `legs.sh 5` reads): the crate stays leg-only and its frontend build
is the one this phase changes. Not `e2e-faults`: no phase-5 task changes a file of `apps/desktop/src-tauri/` (no
`.rs`, `Cargo.toml` or `build.rs` mentioning `e2e-faults`). If a change of this phase turns out to touch such a file,
the phase stops before its red commit: the legs line above is changed in `tasks.md` to name `e2e-faults` too, the
operator approves that edit (a tasks-gate change), and the orchestrator runs `legs.sh 5` again so that the record the
red commit and `tdd-check.sh 5` read names both legs (op 034 contracts/legs-record.md; the implementer never writes
`legs.json`).

### Preconditions and scaffold

- [ ] T077 [US1] [US2] [US3] [US4] Run `units.sh --require-phase 4` (exit 0), then `base.sh 5`
- [ ] T078 [US1] [US2] [US3] [US4] Scaffold commit (no test file), in `apps/desktop/src/`:
  `apps/desktop/src/client/transport.ts` (`IpcTransport` with `invoke` and `openChannel`; the production wrapper over
  `@tauri-apps/api`), `apps/desktop/src/client/tauri-client.ts` (a `MissionStatusClient` class whose members throw
  `Error('Studio #20: phase 5')`), `apps/desktop/src/copy/degraded-copy.ts` (`degradedCopy(cause, os, arch, detail)`
  returning `{}`), `apps/desktop/src/host/session.ts` (takes `mount` as a parameter, type-only shell imports, members
  throwing), `apps/desktop/src/host/history.ts`, `apps/desktop/src/host/refocus.ts`,
  `apps/desktop/src/host/desktop-host.ts` (signatures, members throwing). Commit
  `chore(016): phase 5 scaffold — web adapter modules`, then `scaffold.sh 5`

### Red tests (one commit)

- [ ] T079 [P] [US1] [US3] Add `apps/desktop/test/tauri-client.test.ts` (the real client over a scripted transport
  fed from `ipc-fixtures`; research R11): every read fixture round-trips to the port's `Result`; a decode failure
  answers `transport`; `connection.state` starts `connecting` and the first state message moves it, with no
  subscription; a state is forwarded only for a greater `seq` and a different state; a change with an older epoch is
  dropped; malformed `data` calls `studio_stream_reset { id, epoch, cursor: lastDeliveredCursor }` and expects
  `epoch + 1`; an unsubscribe before `{ id }` sends `studio_unsubscribe` on arrival and delivers nothing, and a
  `{ stale: true }` answer clears it; messages after an unsubscribe are ignored; a replaced client's reads never
  resolve and its Channel messages are ignored; an aborted read rejects with `AbortError` (data-model.md
  "DesktopClient": `DesktopClient.replaced`, `DesktopClient.lastSeq`, `DesktopClient.pendingUnsubscribe`,
  `DesktopClient.expectedEpoch`, `DesktopClient.lastDeliveredCursor`; FR-002–FR-005, FR-024)
- [ ] T080 [P] [US2] Add `apps/desktop/test/degraded-copy.test.ts`: the six texts of FR-011 (not found,
  cannot execute with the OS's quarantine explanation, crashing, contract mismatch, supervisor panicked, macOS x64
  not found with the rc.5 note) for `linux`, `macos`/`aarch64`, `macos`/`x86_64` and `windows`; texts where retrying
  helps name "File › Retry"; the macOS not-found text points to `STUDIO_MISSION_STATUS_SERVICE` (research R17); no
  text echoes anything but the core's safe candidate path; no absolute user path in fixtures (FR-011, SC-003
  selection half)
- [ ] T081 [P] [US3] [US2] Add `apps/desktop/test/session.test.ts` over a recording fake `MountedShell`: one mount at
  start with no client on the start route; an open marks the old client replaced, then `setClient(new,
  '/missions')`; never `destroy()`; `routeChanged('/projects')` with a project open calls `setClient(null)` and then
  `studio_close_project`; an `AppMessage project-opened` is applied as the host's own open; `setCopy` runs before a
  state is forwarded whenever the copy key `(cause, os, arch, detail)` changed, including a cause change under the
  same state (FR-009, FR-011, US3-1, US3-2, D1)
- [ ] T082 [P] [US1] Add `apps/desktop/test/history.test.ts` over a fake `History`/`Location`: start route from
  `location.hash` (`/projects` when empty); replace on `change.replace` true and push on false (mission 009's
  `routeChanged(route, change?: { replace })`); for a call without `change`, the fallback: replace inside mount,
  `setRoute` and `setClient`, else push; an equal route is not pushed; `popstate` calls `setRoute`; Back and Forward
  round-trip (FR-010, research R11) — and `apps/desktop/test/refocus.test.ts` over a fake event target: one call per
  return from a loss even when both events fire, none without a loss, none after unsubscribe (FR-013 `onWindowRefocus`)
- [ ] T083 [P] [US3] [US4] Add `apps/desktop/test/desktop-host.test.ts`: the `ShellHost` members over a scripted
  transport: `openProject` per `OpenOutcome` arm; `listRecentProjects` and `listFolders` resolve the decoded entries for
  an `ok: true` listing, and reject on a wire `{ ok: false }` and on a decode failure (never resolve `[]` or an empty
  folder list) (contracts/ipc.md listings, data-model.md "Web host", analysis U5). The test asserts the rejection
  only: the shell's `safeListRecentProjects` and `safeListFolders`, which turn it into `{ ok: false }`, its listing
  error, live in `packages/mission-shell/src/core/host.ts`, which none of the package's `exports` (`.`, `./testing`,
  `./shell`) reaches, and `packages/mission-shell/test/logic/host.test.ts` already pins that a rejecting member gives
  `{ ok: false }`; the test takes no run-time import from `@moes-media/mission-shell` and no relative path into its
  `src/` (analysis U12); `copyText` answers per `copied`/`manual`; `openExternalLink` re-validates the scheme and calls
  `studio_open_link` once without navigating; no browser storage is used (FR-013, US4)
- [ ] T084 [US1] [US2] [US3] [US4] Commit T079–T083 alone, signed off: `test(016): phase 5 red — web adapter and
  host`. Run `red.sh 5 phase`; it must report `"red":true`

### Green

- [ ] T085 [US1] Implement `apps/desktop/src/client/transport.ts` and `apps/desktop/src/client/tauri-client.ts` per
  data-model.md "DesktopClient" and research R11: `connection.state` starts `connecting` and opens a
  `studio_connection` Channel at creation; `DesktopClient.lastSeq` forwards a state only for a greater `seq` and a
  different state; `DesktopClient.replaced`, once set, leaves reads pending (unless aborted) and ignores Channel
  messages; per subscription, `DesktopClient.pendingUnsubscribe` sends `studio_unsubscribe` when the `{ id }`
  arrives and a `{ stale: true }` answer clears it, `DesktopClient.expectedEpoch` drops a change with a lower epoch
  and is set to `epoch + 1` after a reset, `DesktopClient.lastDeliveredCursor` is the cursor sent with
  `studio_stream_reset` (FR-002–FR-005, FR-024)
- [ ] T086 [P] [US2] Implement `apps/desktop/src/copy/degraded-copy.ts` (one function of `(cause, os, arch, detail)`,
  research R11, R17, R18) (FR-011)
- [ ] T087 [US3] [US2] Implement `apps/desktop/src/host/session.ts`, `apps/desktop/src/host/history.ts` and
  `apps/desktop/src/host/refocus.ts` per data-model.md "Web host" (FR-009, FR-010, FR-011, FR-013)
- [ ] T088 [US3] [US4] Implement `apps/desktop/src/host/desktop-host.ts` (the desktop `ShellHost` members over the
  commands; `listRecentProjects` and `listFolders` reject on a wire `{ ok: false }` and on a decode failure,
  data-model.md "Web host") (FR-013, spec Edge Cases)
- [ ] T089 [US1] Write `apps/desktop/src/main.ts`: the only module with a run-time import of
  `@moes-media/mission-shell/shell`; registers the `mission-ui` elements, reads `studio_platform` once, opens
  `studio_app_events`, mounts the shell in desktop mode through `apps/desktop/src/host/session.ts`; it is built only by
  the dormant gates and typechecked by `typecheck:full`. Add `apps/desktop/src/svelte-modules.d.ts` (ambient `*.svelte`
  module declaration, research R2). Probe: run `pnpm --filter @ocelle/studio-desktop typecheck:full` and record in
  `specs/016-desktop-host/reviews/phase-5/evidence.md` that its only tolerated diagnostics are unresolved
  `@spec-kitty/*` modules inside `packages/mission-ui`. If it reports any other diagnostic outside `apps/desktop`, stop
  and put the question to the operator (keep `apps/desktop/src/main.ts` out of the active gate and record FR-001's web
  entry as Deferred (F1) in T100 and T105, or another remedy); do not choose (FR-001, F1, research R2, analysis U3).
  Prerequisites: T085, T087, T088. Paths: adds `apps/desktop/src/main.ts`, `apps/desktop/src/svelte-modules.d.ts`
- [ ] T090 [US1] In the `desktop` gate's `ciCommand` replace `pnpm --filter @ocelle/studio-desktop typecheck` by
  `pnpm --filter @ocelle/studio-desktop typecheck:full`, in the gate step of `.github/workflows/ci.yml` and in every
  entry of `gates/plants/desktop/plant.json` alike (contracts/ci.md, analysis U3). Add the phase-5 plants
  `plant_port_desktop` (`tauri-client.ts` no longer conforming to `MissionStatusClient`) and `plant_entry_desktop`
  (`apps/desktop/src/main.ts` passing the shell mount a `mode` that is not a `ShellMode`), both failing at
  `typecheck:full`, to `gates/plants/desktop/plant.json` with their overlay sources under `gates/plants/desktop/`; run
  the gate's proof and coverage; re-measure and update the budgets in `docs/ci.md` and `ci.yml` if the leg moved past
  them. Prerequisites: T089. Paths: modifies `.github/workflows/ci.yml`, `gates/plants/desktop/plant.json`,
  `docs/ci.md`; adds the two overlay sources under `gates/plants/desktop/`
- [ ] T091 [US1] [US2] [US3] [US4] Write `specs/016-desktop-host/reviews/phase-5/evidence.md` (redacted): quickstart §5
  output, the gate command passing (with `typecheck:full`), `pnpm lint` passing, the T089 probe, plant results

**Checkpoint**: every adapter and host rule is tested in Node now; only the bundled run waits on #9–#14.

---

## Phase 6: Real-webview end-to-end, dormant (Priority: P1) — User Stories 1, 2, 3, 5 (FR-008, SC-001–SC-003, SC-008; F1)

**Goal**: the end-to-end run of the built app in the real webview is written, runnable as soon as `mission-ui`
builds, and registered as the dormant gate `desktop-e2e` with its plant.

**Independent test**: `apps/desktop/e2e/run.test.mjs` passes and fails on the phase base; `node
scripts/gate-proof.mjs coverage` accepts the dormant entry; the run itself is recorded as not run until #9–#14
(quickstart §6, research R22).

**Legs**: studio-desktop, e2e-faults

Why these legs (the line above is the one op 034's `legs.sh 6` reads): T095 changes
`apps/desktop/src-tauri/src/faults.rs`, which is compiled only with `e2e-faults`, so without both legs the cargo
suite is 2 for this phase under op 034.

### Preconditions, scaffold and red tests

- [ ] T092 [US1] [US2] [US3] [US5] Run `units.sh --require-phase 5` (exit 0), then `base.sh 6`, and opt the phase in
  to the `studio-desktop` and `e2e-faults` legs as T031 recorded (the phase's legs line names both, because T095
  changes `faults.rs`)
- [ ] T093 [US1] Scaffold commit (no test file): `apps/desktop/e2e/run.mjs` exporting the launcher with a body that
  returns exit 0 at once. Commit `chore(016): phase 6 scaffold — e2e launcher`, then `scaffold.sh 6`. Add
  `apps/desktop/e2e/run.test.mjs` (014's `node` suite): over injected `PATH`, environment and scratch directories, the
  launcher exits non-zero with a reason naming what is missing when `tauri-driver`, `WebKitWebDriver`, the display
  (`xvfb-run`) or the stub binary is absent, and when a test listed in `apps/desktop/e2e/expected.json` is missing from
  the run's results or skipped; it exits 0 only when every listed test passed (FR-008, research R8). Commit alone,
  signed off: `test(016): phase 6 red — e2e launcher`; with both legs opted in (T092), run `red.sh 6 phase`, which must report `"red":true` on
  assertions. (The scaffold comes first because a missing module at a red commit is exit 2 under 014; only `tdd-check`'s
  final-tests-on-base run counts the module missing on base as red, by 014's FR-018, given this scaffold.)

### Green

- [ ] T094 [US1] Implement `apps/desktop/e2e/run.mjs` and the `e2e` script in `apps/desktop/package.json`: build the
  full web entry and `tauri build --debug --no-bundle --features e2e-faults`, start `tauri-driver` under `xvfb-run`
  with `STUDIO_MISSION_STATUS_SERVICE` set to the built stub, run the e2e specs with a separate vitest config
  `apps/desktop/vitest.e2e.config.ts` (excluded from `test`), compare results with `expected.json` (research R8)
- [ ] T095 [P] [US1] Add `apps/desktop/e2e/webdriver.ts` (a small fetch-based W3C WebDriver client, no new npm
  dependency) and, in `apps/desktop/src-tauri/src/faults.rs` under `e2e-faults` only, the initialization script that
  raises the resource-timing buffer and installs a buffered `PerformanceObserver` (research R8)
- [ ] T096 [P] [US1] Add `apps/desktop/e2e/specs/reads-and-changes.e2e.ts` (all nine reads and five `Change` kinds
  reach the mounted shell, SC-001, US1-1, US1-2) and `apps/desktop/e2e/specs/requests.e2e.ts` (the buffered record is
  non-empty, holds the app's assets and exactly one navigation, and lists only `tauri:`, `ipc:`,
  `http://tauri.localhost`, `http://ipc.localhost` URLs; a loopback listener on `127.0.0.1:<random>` that the webview
  `fetch`es sees zero connections and the fetch rejects; SC-002, FR-007, US1-6)
- [ ] T097 [P] [US2] Add `apps/desktop/e2e/specs/degraded.e2e.ts`: after opening a project, each of the five causes the
  Linux app reaches (not found, cannot execute, crashing, contract mismatch, supervisor panicked through
  `STUDIO_DESKTOP_E2E_FAULT`) shows its own banner text with the app still responsive, measured as: once the banner
  shows, a `studio_platform` call issued from the webview through the WebDriver session resolves within 2 s, the
  shell's navigation to `/projects` renders the picker within 2 s, and the app process is still running at the end
  of the test (SC-003 running half, US2 independent test). In T096–T098, a spec whose stub project uses a scenario sequence counts
  every request that passes the stub's guard, including requests a fixture or example header answers (Notes, "Stub
  scenario counting")
- [ ] T098 [P] [US3] [US5] Add `apps/desktop/e2e/specs/switching.e2e.ts` (ten switches show only the current project's
  data, SC-008 data half; a keyboard-only switch keeps focus in the shell, US3-1) and
  `apps/desktop/e2e/specs/zoom.e2e.ts` (a zoom item through `STUDIO_DESKTOP_E2E_ACTION` changes the zoom factor, D5);
  list every spec's tests in `apps/desktop/e2e/expected.json`
- [ ] T099 [US1] Add `gates/plants/desktop-e2e/plant.json` (`ciCommand` of contracts/ci.md: build the stub, then `pnpm
  --filter @ocelle/studio-desktop e2e`; the plant makes the web entry `fetch` a loopback URL at start,
  `plant_e2e_outside_request`) and the `desktop-e2e` entry in `gates/dormant.json` with its reason (needs the
  `mission-ui` bundle, `@spec-kitty/*` until #9–#14); add it to `docs/ci.md` "Dormant gates" with the re-activation
  steps (job using `desktop-env` with `e2e: 'true'`, proof-leg entry, `all` dependency); run `node
  scripts/gate-proof.mjs coverage` (F1, contracts/ci.md)
- [ ] T111 [US1] Launcher test in the active gate: `.github/workflows/ci.yml`, `gates/plants/desktop/plant.json`.
  Append `&& node --test apps/desktop/e2e/run.test.mjs` to the `desktop` gate's `ciCommand`, in the gate step and in
  every plant entry alike, in one commit (the hygiene gate's `gate-proof.test.mjs` requires them equal); run
  `node --test scripts/gate-proof/gate-proof.test.mjs`, `node scripts/gate-proof.mjs coverage` and the gate's proof
  (every plant still fails with its pattern) (FR-008, contracts/ci.md, analysis C4). Prerequisites: T094, T099.
  Paths: modifies `.github/workflows/ci.yml`, `gates/plants/desktop/plant.json`
- [ ] T100 [US1] [US2] [US3] [US5] Confirm `pnpm --filter @ocelle/studio-desktop typecheck:full` (the `desktop` gate's
  typecheck since T090) covers `apps/desktop/e2e/` and passes, and that `pnpm lint` passes; write
  `specs/016-desktop-host/reviews/phase-6/evidence.md` (redacted) with the not-run record of research R22, deferred by
  the spec's plan-gate amendment F1: SC-001; SC-002's request-record and listener half; SC-003's running-app half;
  SC-008's data half; US1's independent test and scenarios 1, 2, 6. Also record as exercised only by the dormant e2e
  (clippy under `e2e-faults` is their only active check, analysis U5): the `STUDIO_DESKTOP_E2E_FAULT=supervisor-panic`
  hook of T072 and the resource-timing initialization script of T095

**Checkpoint**: the end-to-end run exists, typechecks and is proven by a plant the day it is re-activated.

---

## Phase 7: Installer prerequisites and docs (Priority: P2) — User Story 7, User Story 5 (FR-021 part, FR-022, FR-023; O1)

**Goal**: the release-binary check and the dormant `desktop-bundle` gate exist; the README states how to run the app
against `studio-stub` and every limit of this mission. Per O1 the installer workflow itself lands with the
`desktop-bundle` re-activation.

**Independent test**: `apps/desktop/scripts/check-release-binary.test.mjs` passes and fails on the phase base;
coverage accepts the dormant entry; the README lists every limit of quickstart §7 (quickstart §8).

This phase has no legs line, so op 034's `legs.sh 7` records no legs (`{"legs": []}`; no line means no legs, op 034
contracts/legs-record.md). No phase-7 task changes a file of `apps/desktop/src-tauri/` (the release-binary check and
its test are under `apps/desktop/scripts/`, the `desktop-bundle` plants under `gates/plants/`). If a change of this
phase turns out to touch the crate, the phase stops before its red commit: a legs line naming `studio-desktop`, and
`e2e-faults` too when the file is the crate's `src/lib.rs`, `Cargo.toml`, `build.rs` or any `.rs` file that mentions
`e2e-faults`, is added to this section of `tasks.md`, the operator approves that edit (a tasks-gate change), and the
orchestrator runs `legs.sh 7` again before the red commit (the implementer never writes `legs.json`).

### Preconditions, scaffold and red tests

- [ ] T101 [US7] [US5] Run `units.sh --require-phase 6` (exit 0), then `base.sh 7`
- [ ] T102 [US7] Add `apps/desktop/scripts/check-release-binary.test.mjs` (Node suite, scratch files): a file
  containing `STUDIO_DESKTOP_E2E_` makes the check exit non-zero and name the string; a file without it exits 0; a
  missing binary path exits non-zero (research R10). First a scaffold commit (no test file):
  `apps/desktop/scripts/check-release-binary.mjs` that exits 0 at once, `chore(016): phase 7 scaffold — release
  binary check`, then `scaffold.sh 7` (as T093). Then commit the test alone, signed off: `test(016): phase 7 red —
  release binary check`; run `red.sh 7 phase`, which must report `"red":true` on assertions

### Green

- [ ] T103 [US7] Implement `apps/desktop/scripts/check-release-binary.mjs` (the release binary path from Tauri's
  target directory, or an argument) (research R10, R16)
- [ ] T112 [US7] Release-binary test in the active gate: `.github/workflows/ci.yml`, `gates/plants/desktop/plant.json`.
  Add `apps/desktop/scripts/check-release-binary.test.mjs` to the `node --test` that T111 appended to the `desktop`
  gate's `ciCommand` (final form in contracts/ci.md), in the gate step and every plant entry alike, in one commit; run
  `node --test scripts/gate-proof/gate-proof.test.mjs`, `node scripts/gate-proof.mjs coverage` and the gate's proof, so
  the check that keeps `e2e-faults` out of release binaries stays guarded while `desktop-bundle` is dormant (research
  R10, contracts/ci.md, analysis C4). Prerequisites: T103, T111. Paths: modifies `.github/workflows/ci.yml`,
  `gates/plants/desktop/plant.json`
- [ ] T104 [US7] Add `gates/plants/desktop-bundle/plant.json` (`ciCommand` of contracts/ci.md: `typecheck:full`,
  `build`, `tauri build --bundles appimage`, the release-binary check) with its two plants (`e2e-faults` enabled in
  the release build, failing at the `compile_error!`; the guard removed and the feature enabled,
  `plant_release_binary_desktop`) and the `desktop-bundle` entry in `gates/dormant.json`; add it to `docs/ci.md`
  "Dormant gates"; run `node scripts/gate-proof.mjs coverage` (F1, O1)
- [ ] T105 [P] [US7] [US5] In `README.md` add how to run the desktop app against `studio-stub` (build the stub, set
  `STUDIO_MISSION_STATUS_SERVICE` to `target/debug/studio-stub`, start the app), confirm the `Gate: unit-tests` note
  of T013, and list the limits: native runtime on macOS and Windows (Job Object, `PATHEXT`, the macOS exit hook) not
  run in CI; keyboard runs on the OS dialogs and keyboard operation of the native menu not run in CI; unsigned
  binaries; macOS installer Apple silicon only; the R22 criteria (including SC-005 and US5-2's built-bundle check)
  not run until #9–#14, as the spec's plan-gate amendments F1 and O1 defer them; the `supervisor-panic` hook and the
  resource-timing script exercised only by the dormant e2e (T100); the lasting never-read recent-entry limit of D2
  (FR-022, quickstart §7, research R22)
- [ ] T106 [US7] Confirm the O1 boundary: the installer workflow, its vitest check and its cost text are absent.
  This branch adds no `.github/workflows/desktop-installers.yml`, no `apps/desktop/test/installer-workflow.test.ts`
  and no installer cost text in `docs/ci.md`; contracts/ci.md keeps their specification for the re-activation pull
  request (spec plan-gate amendment O1, FR-021, SC-005; analysis I9: the paths stay off the first line so they are
  not routed as phase paths)
- [ ] T107 [US7] Confirm FR-023 and D3: `git diff --stat "$(cat specs/016-desktop-host/reviews/phase-1/base.sha)"..HEAD
  -- packages/mission-ui packages/mission-shell tooling/speckit/governance/classes.json` is empty, and record it
- [ ] T108 [US7] [US5] Run both gate commands (`rust`, `desktop`), `pnpm lint` and
  `node scripts/gate-proof.mjs coverage` on the phase head; write `specs/016-desktop-host/reviews/phase-7/evidence.md`
  (redacted): outputs, T106 and T107 results, and the mission's complete not-run list (quickstart §7, research R22)

**Checkpoint**: the mission's deliverables are in place; the bundle, the end-to-end run and the installers wait on
#9–#14 behind proven dormant gates.

---

## Dependencies and execution order

- **Phases are sequential** (plan § Phases): 1 → 2 → 3 → 4 → 5 → 6 → 7. Phase 3 needs 1 (workspace and toolchain
  targets) and, through the order, 2; phase 4 needs 2 (`is_live`, stub scenarios) and 3 (crate, wire types, gate);
  phase 5 needs 3 and 4 (the commands it calls); phase 6 needs 5; phase 7 needs 3 and 4. Outside the branch: 005,
  006 and 014 before phase 1 (T001); op 034 (#225) before phase 3 (T031), and phase 3's pre-base commit (the
  `e2e-faults` feature on the placeholder crate, decision I19 = (b)) before `base.sh 3`.
- **Within a phase**: preconditions → (fixtures, phase 3) → scaffold → red commit → green → plants → measurements →
  evidence. Phase 1 has a second red/green pair (T113, operator decision phase-1-scope = (a)) after its first green
  (T007, T008) and before T009. In phase 3 the fixtures commit (T032) precedes every type (T036), and the cross-target
  probe (T034) follows the scaffold commit (T036), before the red commit (analysis U10). In phase 4 the `src/lib.rs`
  edits (T070, T071, T072) run in that order, and T073 follows T071 (`tauri.conf.json`). A change to a gate step and to
  its plants' `ciCommand` is one commit (T010 with T011, T047 with T048, T074, T090, T111, T112), so no commit leaves
  the hygiene gate's `gate-proof.test.mjs` red (analysis I7, I12).
- **User stories**: US7 is phases 1, 3 (gate) and 7; US6 is phases 2 and 4; US1 runs through phases 2–6; US2, US3 and
  US4 are phases 4 and 5 (and 6 for US2, US3); US5 is phases 4, 6 and 7. No story is complete before phase 5 (P1
  stories) or phase 7; US7's installer half (FR-021, US7-4, SC-005) is deferred by the spec's plan-gate amendment
  O1 to the `desktop-bundle` re-activation pull request.

## Parallel opportunities

- Phase 1: T004 ∥ T005 (red); T008 ∥ T013 alongside T007; T113 (red commit, then green) after T008 and before T009;
  then T009–T011.
- Phase 2: T018 ∥ T019 ∥ T020 ∥ T021 (red); T027 ∥ T028 ∥ T029 alongside the supervisor chain T023 → T024 → T025 →
  T026.
- Phase 3: the pre-base commit (decision I19 = (b)) before T031; T037 ∥ T038 ∥ T039 ∥ T040 (red); T045 ∥ T046 ∥
  T110 ∥ T114 ∥ T116 alongside T042–T044; T047 and T048 in one
  commit; T109 after T049; T115 after T109 (or later, once a CI run exists).
- Phase 4: T053–T062 all in parallel (red, separate files); T067 ∥ T068 ∥ T069 ∥ T070 after T064–T066; T073 after
  T071 (both edit `tauri.conf.json`).
- Phase 5: T079–T083 in parallel (red); T086 alongside T085, then T087 ∥ T088.
- Phase 6: T095 ∥ T096 ∥ T097 ∥ T098 after T094; T111 after T099.
- Phase 7: T105 alongside T103–T104; T112 after T103.

## Implementation strategy

- **MVP**: phases 1–5 together deliver the P1 stories (US1 browse, US2 degraded start) in a running app whose every
  rule is tested on Linux, but the bundled run waits on #9–#14 (F1). The first reviewable increment is phase 1 (US7's
  workspace half, #27), which other missions can consume on its own.
- **Increments**: phase 2 makes `studio-core` Windows-complete; phase 3 is the contract and the gate; phase 4 the
  native host; phase 5 the web side; phases 6 and 7 add the dormant gates and the docs.

## Notes

- **Story runner coverage** (decision of 2026-12-22, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck;
  research R1). Red and green evidence follows mission 014's model: `story-suites.mjs` selects suites from the paths
  a phase changes (`red.sh` from the phase base to the red commit, `tdd-check` from the base to HEAD), a changed
  test file that no selected suite runs is exit 2, and `tdd-check`'s final-tests-on-base run alone counts a build
  failure on new Rust items (014 FR-016) or a missing new relative module after a scaffold (014 FR-018) as red; red
  commits are judged without those rules. Phases 1 and 2 need 014 only: their tests are under `crates/*/tests/`
  (014's `cargo` suite, `cargo test --workspace`; the placeholder `studio-desktop` still builds without Tauri) and
  `Cargo.toml` is a shared input. From phase 3 on, `apps/desktop/test/**/*.test.ts` and a Tauri `studio-desktop`
  need op 034 (#225), the follow-up op to 014: its `apps/desktop` vitest suite (with a typecheck the runner runs itself, from the fixed pair that matches the
  package's `typecheck` script text; Notes, "Decision OQ-1"), its
  cargo suite and two opt-in legs, `studio-desktop` (with `build:minimal` and the webkit2gtk packages) and
  `e2e-faults` (under `xvfb-run`). Op 034's scope rule: the cargo suite tests every workspace member, whatever
  `default-members` says, except an opt-in-only crate; `studio-desktop` leaves the default scope (is run only by the
  `studio-desktop` leg) only once it depends on `tauri` or `apps/desktop/package.json` exists, and the phase HEAD's tree
  decides that for every run of the phase (each red commit, the final tests on base and on the scaffold, and HEAD).
  Under op 034, any `apps/desktop/src-tauri` `.rs` file, `Cargo.toml` or `build.rs` that mentions `e2e-faults` is an
  `e2e-faults` input, so a phase that changes one (or the crate's `src/lib.rs` or `Cargo.toml`) opts in to that leg
  too. T031 stops the run until op 034 is on `origin/main` and in this branch, and records how a phase opts in to each
  leg; each of phases 3 to 6 states its legs in its legs line, exactly in op 034's grammar (phase 3: both; 4: both;
  5: `studio-desktop`; 6: both), and phase 7 has no legs line (no line means no legs); the orchestrator's `legs.sh N`
  records them before the red commit. Phases 6 and 7 red-test
  with `*.test.mjs` files (014's `node` suite) after a scaffold commit (T093, T102); their `apps/desktop` source changes
  select op 034's suites in `tdd-check`. In CI those two files run in the active `desktop` gate, appended to its
  `ciCommand` by T111 and T112 (analysis C4); the vitest project over `test/` does not reach them.
- **Red commits** (plan.md phases 1 and 3, research R15, aligned after the analysis, finding I4). Phase 1 records the
  failing cross-target checks with the probe (T002) before the cfg gates fix them (T009); its red commit is the
  `studio-workspace-check` tests (T004–T006), because neither `.github/workflows/ci.yml` nor a cross-target check is a
  test file under `test_pathspec`. The phase-1 probe found the `studio-core` library itself failing both targets
  (`E0599`, `ChildGuard::pgid`, from mission 006); under the operator's decision phase-1-scope = (a) T113 fixes it in
  phase 1 with a second red commit, `crates/studio-workspace-check/tests/cross_target.rs`, which wraps the library's
  cross-target check in a test. `red.sh` cannot record a second `phase` red without replacing the first, so its evidence
  is `red-t113.log` plus `cross_target.rs` failing in `tdd-check.sh`'s final-tests run against the scaffold
  (`check-final-tests-on-scaffold.log`); the final-tests-on-base run is refused for the moved `members.rs`, a refusal
  the operator accepted at the phase-1 gate (`reviews/phase-1/operator-accepted.md`; T113). Phase 3 commits the
  hand-written fixtures alone before either side's types (T032); its red commit is both sides' fixture tests
  (T037–T041).
- **`exit_paths` red evidence.** `exit_paths.rs` is compiled only with `e2e-faults`; its red and green evidence comes
  from op 034's opt-in `e2e-faults` leg (T063), and the `desktop` gate runs it from phase 4 on, after T074 adds it
  to the gate's `ciCommand` (phase 3's command cannot name the target before `tests/exit_paths.rs` exists, analysis
  I12).
- **Dormant gates never count as coverage** (`docs/ci.md` "Dormant gates"). The criteria of research R22 stay "not
  run" in every phase's evidence and the README until #9–#14 land and `desktop-e2e` and `desktop-bundle` are
  re-activated, each in one pull request; the spec's plan-gate amendments (F1, O1) defer them there, and the mission
  is accepted without them. The installer workflow, its vitest check and its cost text land in the
  `desktop-bundle` re-activation pull request (O1).
- **Mnemonics** (analysis I6). FR-014, SC-009 and the Native menu entity say every menu item has a mnemonic; macOS
  menus have none, so T058 and T069 give mnemonics on Linux and Windows only (research R18). The spec text is not
  amended here (the spec is approved); the operator may record "a mnemonic where the OS supports one" as a
  wording amendment.
- **Licence spelling** (analysis I8). Code identifiers and menu labels use "licence" (`BundledFile::Licence`,
  `AboutText.licence`, the Licence item; data-model.md "NativeUi seam"); only the file keeps its name `LICENSE`.
- **Review routing gap** (D3): later changes to `apps/desktop/ipc-fixtures/**` and `apps/desktop/src/client/**` are
  not routed to the contract lens until #125; this mission's own changes are reviewed through its class.
- **Stub scenario counting** (phase-2 review R1-02). In `studio-stub`, every request that passes the guard consumes the
  next step of its operation's scenario sequence, also when a fixture or example selection header then decides the
  answer (`crates/studio-stub/src/lib.rs` crate docs). Phase 4 and phase 6 host tests that mix selection headers with
  scenario sequences (T053, T055, T060, T096–T098) count those requests when they place the steps.
- **Decision OQ-1 = (a)** (operator, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; stands). Op 034's
  desktop suite never runs or parses the package's `typecheck` script: on every run that selects it, including
  `tdd-check`'s final-tests run on the scaffold and `red.sh` at the red commit (T041), it requires the script text to
  equal its fixed pair (`node scripts/typecheck.mjs`, or `node scripts/typecheck.mjs --full` for the full variant,
  T035), runs the paired argv itself (`tsc --noEmit -p tsconfig.json --pretty false`, or `tsconfig.full.json`),
  applies the `@spec-kitty/*` suppression itself and checks with `tsc --showConfig` that the tsconfig covers every test
  file (op 034 plan D3 "Fixed command" and tasks "Re-pin record"). The complete wrapper
  `apps/desktop/scripts/typecheck.mjs` (exactly those `tsc` argvs and that one suppression, contracts/ci.md) is still
  part of T036's scaffold commit: the package script T035 names resolves from the first commit that has
  `package.json`, the `desktop` gate and local runs use it, and it agrees with the runner's pair from the scaffold on.
  T044 keeps only the `ProjectEntry`/`FolderEntry` probe. The wrapper is a build tool, not behaviour under test, and no
  path of `test_pathspec` matches it, so `scaffold.sh` accepts it. T031 confirms the pairs and tsconfig names as op
  034 landed them.
- **Decision I19 = (b)** (operator, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; analysis I19). Before
  `base.sh 3` (phase 3's opening, "Pre-base step"), implementer-ivan makes one commit, `chore(016): declare the
  e2e-faults feature on the placeholder desktop crate`, adding only `[features] e2e-faults = []` to
  `apps/desktop/src-tauri/Cargo.toml`. Phase 3's base then declares the feature, so the `e2e-faults` leg's
  `--features e2e-faults` is accepted in `tdd-check.sh 3`'s final-tests-on-base run (op 034 plan D10 refuses a
  `--features` refusal on base as red evidence). T033 keeps the feature and does not add it again. The commit is a
  pre-base step, not a numbered task: `base.sh` records the phase base once at `HEAD`, and `units.sh` and the router
  read only numbered tasks of a phase's section, so a phase-3 task for a commit that precedes phase 3's base would be
  ticked in phase 3 while its change lies in phase 2's range. Consequence for the tooling, for the orchestrator: the
  commit falls in phase 2's range, and `base.sh 3` runs `units.sh --require-phase 2`, which needs phase 2's latest
  review to be fresh at `HEAD` (or the operator's acceptance of that round). Phase 2's round 1 is already not fresh at
  b8e7fbf6 (the design edits since its head count as code for `verdict.sh`), so phase 2 has to be made complete again
  at a `HEAD` that holds this commit before `base.sh 3`. Open question for the operator (not decided here): whether
  that is a new phase-2 review round with `tdd-check.sh 2` re-run, or an operator acceptance of phase 2's latest
  round. A re-run of `tdd-check.sh 2` under op 034 would see this commit's `Cargo.toml`, which mentions `e2e-faults`,
  as an `e2e-faults` input (op 034 plan D8 rule 1) while phase 2 has no legs line, so its cargo suite would exit 2.
