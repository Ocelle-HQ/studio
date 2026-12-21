# Implementation Plan: Rust crate rename to the studio- prefix

**Branch**: `claude/w1-design-rust-005-rename` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-rust-crate-rename/spec.md` (spec gate approved at e070e8a); US4
scenario 1 and SC-005 amended at plan squad round 1 by operator decision PLAN-CORRECTNESS-1-006 (option b)

## Summary

Rename the four Rust packages (`kitty-core`, `kitty-stub`, `kitty-desktop`, `kitty-dashboard`) and every name they own
(library, binaries, two environment variables, two stub headers, the stub's default fixtures directory, thread and
temporary-directory prefixes) to the `studio-` prefix, with no aliases; move `crates/kitty-*` to `crates/studio-*`;
update the plants, the hygiene code-file list, the README, `docs/ci.md`, comments, scripts and shell support files; and
add a check to the existing hygiene gate (FR-012) that fails, naming file and line, when a checked name reappears
outside the closed exclusions of FR-010 and the allowed mission references of FR-013. The hygiene plant gains one leg
for it. Behaviour is otherwise unchanged (FR-007): every existing test survives under its renamed inputs, and the
only new tests are the old-names-have-no-effect tests and the check's own tests.

## Technical Context

**Language/Version**: Rust 1.98.1 (pinned in `rust-toolchain.toml`), edition 2021; Node (the repository's pinned
version) for the hygiene scripts.

**Primary Dependencies**: none added. Cargo workspace (`Cargo.toml`, `Cargo.lock`); the hygiene runner
`scripts/check-hygiene.mjs` and its modules in `scripts/hygiene/`; the gate proof in `scripts/gate-proof` reading
`gates/plants/*/plant.json`.

**Storage**: N/A.

**Testing**: `cargo test --workspace --frozen` (rust gate, with `cargo fmt --all --check` and
`cargo clippy --workspace --all-targets --frozen -- -D warnings`); `pnpm hygiene && pnpm test:scripts &&
pnpm test:terminology` (hygiene gate); the gate-proof plant legs for both gates.

**Target Platform**: Linux CI (ubuntu) for the gates; the crates are host-neutral.

**Project Type**: Cargo workspace (two library crates, two placeholder host binaries) inside a pnpm monorepo.

**Performance Goals**: The FR-012 check adds one pass over the files the hygiene runner already reads; target well
under one second on the current tree (it reuses the runner's file list and text, research R5).

**Constraints**: No aliases or fallbacks for old names (FR-004 to FR-006). `kitty-specs/`, `.kittify/`, `vendor/`
and the Spec Kit records unchanged (FR-010, SC-004). `Cargo.lock` stays usable with `--frozen`. The repository
merges by squash or rebase (linear history, `docs/ci.md`), so `git log --follow` must work on the squashed diff
(research R2).

**Scale/Scope**: about 60 tracked files outside the records name a checked name (≈200 matching lines in `crates/`
and `README.md`, ≈40 elsewhere; inventory in research R1).

**Preconditions (checked before implementation starts; spec Assumptions)**:

1. Op 004 (`ops/004-supervisor-exit-race`, #62) has merged to `main` and removed the "Known flake" paragraph from
   `docs/ci.md`. If it merged with the paragraph in place, the case returns to the operator.
2. The mission branch is cut from, or merged with, a `main` that contains op 004. Nothing else in the lane edits
   `crates/kitty-*` while this mission is open (the #31 mission 006 is specified against the new names and starts
   after this one).
3. Implementation may start before triage 011 (operator decision, PLAN-CORRECTNESS-1-003 option b). Before phase 1,
   the hygiene gate's findings on the base commit are recorded (research R8); until 011 is on `main` they are the
   operator-id findings. Landing is unchanged: 005 lands only after op 004 and triage 011 are on `main`, with the
   hygiene gate fully green (exit 0, no finding) on the branch head before merge (SC-006).
4. Mission 014 (the story-tooling test suites and tdd-check exit-code rules) is on `main` and the branch is merged
   with it, with the scope the operator amended for this mission (analysis Q1 and Q4 (a)): (i) `gates/plants/**`
   counts as run by the Node suite, so a phase that changes a plant descriptor is not `uncovered`; (ii) in
   tdd-check's check 2, an exit 2 on base counts as red when the scaffold check (check 3) gives an assertion red, both
   for a cargo build failure and for a Node `ERR_MODULE_NOT_FOUND`; (iii) amendment 4 (Q4 (a)): in check 2, the
   uncoded rustc error from `env!("CARGO_BIN_EXE_<bin>")` (environment variable not defined; no error code) counts as
   compile-red when the phase adds that binary, under the same scaffold condition (check 3 gives an assertion red).
   With 014, each story worktree installs the locked workspace dependencies offline, so test files that import `yaml`
   (`hygiene.test.mjs`, `gate-proof.test.mjs`) run in it. If 014 lands without any of the three parts of that scope,
   the case returns to the operator before phase 1.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How the plan meets it | Status |
| --- | --- | --- |
| III Cross-runtime contracts | No contract string changes: `ConnectionState` values, the OpenAPI document, fixtures and SSE frames are untouched. The stub headers are a dev-only selection convention, renamed per the spec. | Pass |
| VI Naming (`studio-` prefix, not piecemeal) | All four packages and every crate-owned name renamed together (spec Assumptions; operator Q3). Screen copy under the Q4 ruling stays out of scope. | Pass |
| VII Hygiene gate green before merge | Landing waits for op 004 and triage 011 on `main` and a fully green hygiene gate on the branch head (precondition 3, SC-006). Each phase head adds no hygiene finding beyond the operator-id findings on its base. The FR-012 check extends the same gate and, like every rule, prints the rule, file and line, never the matched value. Phase 4 evidence is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh` before it is committed and adds no finding. | Pass |
| VIII Test-first | Each phase has a red commit of test files only: the workspace test (phase 1), renamed name tests plus old-name tests, each red on the base tree or with a positive control that is (phase 2), the FR-012 check's tests including a tree test and a default-mode runner case, run by `pnpm test:scripts` (phase 3), and the hygiene plant descriptor test expecting the new leg (phase 4). Phases 2 and 3 open with a scaffold commit before the red: phase 2's renames only the two `[[bin]]` names (the red tests need `CARGO_BIN_EXE_studio-*`), phase 3's adds `crate-names.mjs` with no behaviour and its import in `scripts/hygiene/index.js`. Their check-2 red is an exit 2 on base (phase 2: the cargo build failure from the uncoded `env!("CARGO_BIN_EXE_studio-*")` error, counted under amendment 4; phase 3: Node `ERR_MODULE_NOT_FOUND`), counted only under the operator's compile-red rule in mission 014 (precondition 4 (ii) and (iii)). Two tdd-check results are accepted by the operator at gate "phase N" with `.specify/extensions/story/scripts/accept.sh N` (N = 1 or 4; analysis Q5 (a)), offered after the first review round of that phase when the accepted check 2 is the only blocking item, recorded with the operator's id (never by the implementer) and reported as they are, never as passed; the landing pass folds phases 1 and 4 citing these acceptances: phase 1's check 2 (the moved tests are not workspace members on base; check 1, the gate-proof anchor test and the rename-detection evidence stand in; analysis Q2) and phase 4's check 2 (every file phase 4 changes is a test file, so the overlay on base equals HEAD; structural; analysis Q3). Rust red tests are integration tests under each crate's `tests/`. No `tdd-exempt.md` needed. | Pass (with the two operator-accepted check-2 results) |
| Governance inputs (plants, hygiene lists) | Plants retargeted and re-proved (FR-008, SC-003); the hygiene plant gains one leg (FR-012). The exclusion set is closed and named by path (research R4). | Pass |

Post-design re-check (after Phase 1 artifacts): unchanged, no violations, Complexity Tracking empty. Re-check after
the cross-artifact analysis (operator answers Q1–Q5): the VIII row names the phase 2 and 3 scaffolds, their reliance on
the compile-red rule of mission 014 (precondition 4, amendment 4 included for phase 2's uncoded `env!` error), and
the two check-2 results the operator accepts at gates "phase 1" and "phase 4" through `accept.sh N` after the first
review round; no principle is relaxed beyond what the operator accepted.

## Project Structure

### Documentation (this feature)

```text
specs/005-rust-crate-rename/
├── spec.md
├── plan.md              # this file
├── research.md          # R1–R8
├── data-model.md        # the name map and the FR-012 check's model
├── quickstart.md        # validation run
├── contracts/
│   └── names.md         # outward names (old → new) and the check's report format
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
Cargo.toml                         # members → crates/studio-core, crates/studio-stub
Cargo.lock                         # regenerated for the renamed workspace members only (R3)
crates/studio-core/                # moved from crates/kitty-core (git mv)
  Cargo.toml                       # name, [[bin]] studio-fake-service (path in phase 1, name in the phase 2 scaffold), dev-dep studio-stub
  src/bin/studio-fake-service.rs   # moved from src/bin/kitty-fake-service.rs; scenario/count file names, usage, stdout
  src/discovery.rs                 # SERVICE_VAR = STUDIO_MISSION_STATUS_SERVICE; module doc: old variable alone → PATH search
  src/routes.rs                    # stderr prefix studio-core:
  src/supervisor/spawner.rs        # thread name studio-core-spawner
  src/{lib,endpoint,facade,forward}.rs # docs and comments only (phase 3 sweep)
  tests/workspace.rs               # pins the four new names and paths
  tests/discovery.rs               # + old variable ignored, child-process test (US2-4, research R6)
  tests/common/mod.rs              # studio-core-{label} temp prefix; scenario file; process-name needle
  tests/common/claims.rs           # claim directory studio-core-test-ports
  tests/supervision.rs             # STUDIO_SUPERVISION_TEST_HOST_ROOT, CARGO_BIN_EXE_studio-fake-service, scenario file, needle
  tests/{reads,status_mapping}.rs  # scenario and count file names, CARGO_BIN_EXE_studio-fake-service
  tests/host_exit.rs               # CARGO_BIN_EXE_studio-fake-service
  tests/**                         # library paths (phase 1); remaining comments and messages (phase 3 sweep)
crates/studio-stub/                # moved from crates/kitty-stub (git mv)
  Cargo.toml                       # name, dev-dep studio-core; [[bin]] studio-stub (phase 2 scaffold); comment names CARGO_BIN_EXE_studio-stub (phase 2 green)
  src/lib.rs                       # x-studio-stub-fixture / x-studio-stub-example; stderr prefix studio-stub:
  src/main.rs                      # <project-root>/.studio-stub/fixtures; USAGE and stderr prefix studio-stub
  tests/select.rs                  # + old header has no effect, non-default values and positive control (US2-2); headers; usage text; temp prefix
  tests/{routes,events,guard}.rs   # x-studio-stub-* headers (routes.rs also its header comment lines)
  tests/binary.rs                  # + default dir is .studio-stub, .kitty-stub not read (US2-3); usage text; temp dirs
  tests/openapi.rs                 # CARGO_BIN_EXE_studio-stub; temp prefix
  tests/upstream_flags.rs          # CARGO_BIN_EXE_studio-stub, default dir .studio-stub, temp prefix studio-stub-{tag}, usage text
  tests/supervised.rs              # CARGO_BIN_EXE_studio-stub; argv0 match studio-stub; temp dir prefix
apps/desktop/src-tauri/            # package studio-desktop; doc comment "Ocelle Studio (desktop)"
apps/dashboard/server/             # package studio-dashboard; doc comment "Ocelle Studio (dashboard)"
gates/plants/rust/plant.json       # targets under crates/studio-core
gates/plants/hygiene/plant.json    # caret-pin target crates/studio-core/Cargo.toml; + old-crate-name leg
scripts/hygiene/crate-names.mjs    # NEW: the FR-012 check (checked names, exclusions, allowed forms); Node built-ins only (no-behaviour stub in the phase 3 scaffold)
scripts/hygiene/crate-names.test.mjs # NEW: its tests; Node built-ins only
scripts/hygiene/index.js           # imports the new test file (phase 3 scaffold commit; index.js is not a test file)
scripts/hygiene/hygiene.test.mjs   # plant descriptor test expects the new leg at index 18 (phase 4 red)
scripts/check-hygiene.mjs          # runs the check in its default branch over listFiles(root) only
scripts/hygiene/legacy-refs.mjs    # CODE_FILES paths → crates/studio-*; LEGACY untouched
docs/hygiene.md                    # Rules: the old-crate-name rule
docs/ci.md                         # hygiene gate row names the check; rename edit a no-op after op 004
README.md, .gitattributes, scripts/contract/generate.mjs,
packages/mission-shell/src/client/fixture.ts, packages/mission-shell/README.md   # FR-009 / FR-013 edits
```

**Structure Decision**: The packages keep their places except the two crate directories, which move. The FR-012
check is a new hygiene module beside the existing ones (`cargo-pins.mjs`, `rust-toolchain.mjs`) and runs inside
`pnpm hygiene`, so the hygiene gate and its plant prove it (research R5).

## Phases (for /speckit-tasks)

All four phases need preconditions 1 to 4 (precondition 4, mission 014 with the operator-amended scope, before
phase 1). Phases 1 and 4 open with a red commit; phases 2 and 3 open with a scaffold commit (no test file; phase 2:
the two `[[bin]]` names only; phase 3: `crate-names.mjs` with no behaviour and its `index.js` import), then the red
commit. Each phase ends with the rust gate green on the phase head and the hygiene gate reporting
no finding other than the operator-id findings present on the phase's base commit (recorded per research R8) and no
`[old-crate-name]` finding. Full green of the hygiene gate is required only before merge (SC-006), after triage 011 is
on `main`. Tasks name files and acceptance checks only; they are profile-neutral.

1. **Packages and paths (US1; FR-001, FR-002, FR-008 paths).** Prerequisites: preconditions 1, 2 and 4, base hygiene
   findings recorded (quickstart §1). Red: `crates/kitty-core/tests/workspace.rs` pins the four new names and paths
   (fails on the old tree). Green: `git mv` both crate directories and the fake-service source file; root members;
   four package names; path dependencies; the fake service's `[[bin]]` `path` follows the moved file (its `name`
   changes in phase 2); `use kitty_core`/`kitty_stub` → `studio_*`; `Cargo.lock` (R3); rust and hygiene plant targets;
   `CODE_FILES` paths. Moved files carry only the edits this phase needs, so rename detection holds (R2). tdd-check's
   check 2 cannot see the moved tests (on base they are not workspace members); its result is accepted by the operator
   at gate "phase 1" with `.specify/extensions/story/scripts/accept.sh 1`, offered after the first review round when
   that check 2 is the only blocking item (analysis Q5 (a); the implementer never runs it), with check 1, the
   gate-proof anchor test and the rename-detection evidence standing in (Constitution Check VIII; analysis Q2). The
   landing pass folds phase 1 citing that acceptance.
2. **Owned names (US2; FR-003 to FR-006a).** Prerequisite: phase 1. Scaffold (no test file): the two `[[bin]]` names
   only (`studio-fake-service` in `crates/studio-core/Cargo.toml`, `studio-stub` in `crates/studio-stub/Cargo.toml`),
   so the red tests can use `CARGO_BIN_EXE_studio-*`; its check-2 red is the base build failure (the uncoded
   `env!("CARGO_BIN_EXE_studio-*")` error) under mission 014's compile-red rule as amended by amendment 4
   (precondition 4 (iii), analysis Q4 (a)). Red: the existing tests' inputs and expectations
   switch to the new binary, variable, header, directory, prefix and fake-service names: `CARGO_BIN_EXE_studio-*`
   (core `host_exit.rs`, `status_mapping.rs`, `supervision.rs`; stub `binary.rs`, `openapi.rs`, `select.rs`,
   `supervised.rs`, `upstream_flags.rs`), the fake service's scenario and count files (`tests/common/mod.rs`,
   `reads.rs`, `status_mapping.rs`, `supervision.rs`), the process-name needle (`tests/common/mod.rs`,
   `supervision.rs`) and the stub's argv0 match (`crates/studio-stub/tests/supervised.rs`), the stub's usage text
   (`binary.rs`, `select.rs`, `upstream_flags.rs`), the stub headers (`select.rs`, `routes.rs` including its header
   comment lines, `events.rs`, `guard.rs`), the default directory (`upstream_flags.rs`), `HOST_ROOT_VAR`
   (`supervision.rs`), the claim directory (`tests/common/claims.rs`), and the test temp-dir prefixes (`select.rs`,
   `binary.rs`, `openapi.rs`, `supervised.rs`, `upstream_flags.rs`, core `tests/common/mod.rs`); and the old-name
   tests are added per research R6: old headers with non-default values and a positive control (US2-2),
   `.kitty-stub/fixtures` not read (US2-3), and the US2-4 child-process test in `tests/discovery.rs` (cleared
   environment, new variable resolved, old variable alone falls through to the `PATH` search and `NotFound`). Old
   names in tests are assembled from parts so no checked name is committed. Green: the code constants, the fake
   service's scenario and count file names, usage and stdout lines, the stub's `USAGE` and the
   `studio-stub:`/`studio-core:` stderr prefixes (`main.rs`, `lib.rs`, `routes.rs`), the spawner thread name,
   the stub `Cargo.toml` comment naming `CARGO_BIN_EXE_studio-stub`, and the `discovery.rs` module doc (an old
   `KITTY_`-prefixed service variable alone is ignored and the `PATH` search applies; contracts/names.md §1). Order
   under the data-model consistency rule: scaffold (`[[bin]]` names; the existing tests no longer compile), red (the
   needle and the scenario and count file names in the tests, now agreeing with the binary name), green (the scenario
   and count file names in the fake service's source). The renames of the spawner thread name, the stderr prefixes and
   the fake service's usage and stdout lines have no phase-2 red: no existing test asserts them and FR-007 adds none;
   the FR-012 tree test (phase 3) guards them against regression, and the phase-2 review is told so.
3. **The FR-012 check and the sweep (US1-4, US3-4, US4; FR-009 to FR-013).** Prerequisite: phase 2. Scaffold (no
   test file): `scripts/hygiene/crate-names.mjs` with its exports and no behaviour, and the import of
   `./crate-names.test.mjs` in `scripts/hygiene/index.js` (`index.js` is not a test file, so it cannot be in the red
   commit; `pnpm test:scripts` reports the missing test file on the scaffold commit only, an intermediate commit under
   the squash merge). Its check-2 red is a Node `ERR_MODULE_NOT_FOUND` on base under mission 014's compile-red rule
   (precondition 4). Red: `scripts/hygiene/crate-names.test.mjs` with the matcher cases of research R4 (groups, CRLF,
   the `spec` exception, the bounded masks with their negative cases, every exclusion with its scope, the finding
   shape with the withheld message, the README note text yielding no finding), the runner tests of R5 (gate-proof's
   `--scan-dir <dir>` and `--scan-dir <dir> --record <file>` forms give no `[old-crate-name]` finding; the default
   mode with `--root` on a temporary git repository holding an assembled checked name gives one, red until the green
   wires the check in), and one tree test that runs the check over the repository's file list, which fails listing
   every remaining file and line; with the scaffold's `index.js` import, the red `pnpm test:scripts` run shows the
   crate-names tests failing. Green: `scripts/hygiene/crate-names.mjs` (Node
   built-ins only) and its call in `check-hygiene.mjs`'s default branch (R5); edit the README, crate docs and
   comments, host doc comments, `.gitattributes`, `scripts/contract/generate.mjs`,
   `packages/mission-shell/src/client/fixture.ts` and `packages/mission-shell/README.md`; reword mission references
   to the FR-013 forms; rewrite bare `contracts/kitty-core-api.md` citations to the record path; the README note on
   the removed names with the exact text of contracts/names.md §1 (FR-011); the README host line of "Run the stub as
   the service" moved out of the code block into prose that does not read as a command (contracts/names.md §1, spec
   SC-005); `docs/hygiene.md` gains an `old-crate-name` entry (what it rejects, the whole-text scan across one line
   break, the `spec` exception, the FR-013 forms, a pointer to `EXCLUDED` in `crate-names.mjs`, default scan only);
   the `docs/ci.md` hygiene gate row names the check; the `docs/ci.md` rename edit is confirmed a no-op (its only
   checked names were in the paragraph op 004 removes). Acceptance: `pnpm test:scripts` output names the crate-names
   tests, failing on the red commit and passing on the green, run as in quickstart §5 (no `node_modules`).
4. **Plant leg and proof (US3; FR-008, FR-012 plant leg, SC-002 to SC-005).** Prerequisite: phase 3. Red:
   `scripts/hygiene/hygiene.test.mjs`'s plant descriptor test appends `[old-crate-name] plant-hygiene-crate-name.txt`
   to the expected `expectFailPattern` list and covers index 18 in the "every generated plant writes exactly its
   target" loop (R7); the red runs in the story worktree because mission 014 installs `yaml` there (precondition 4).
   tdd-check's check 2 is structurally blind here (every file the phase changes is a test file or evidence, so the
   overlay on base equals HEAD); the operator accepts it at gate "phase 4" with `.specify/extensions/story/scripts/accept.sh 4`, offered after
   the first review round when that check 2 is the only blocking item (Constitution Check VIII; analysis Q3, Q5 (a);
   the implementer never runs it), and the landing pass folds phase 4 citing that acceptance.
   Green: append the leg at the end of `gates/plants/hygiene/plant.json` (R7). Proof: run every
   rust and hygiene plant leg with `node scripts/gate-proof.mjs local --only hygiene` and `--only rust` (a throwaway
   worktree of `HEAD`; quickstart §5); record the base hygiene findings, the test-list comparison (SC-002), the
   `vendor`/`kitty-specs`/`.kittify` byte check (SC-004), the rename-detection check (R2), the plant-leg runs and the
   README stub command run with the host line recorded as not run until #20 (SC-005, quickstart §7) as evidence under
   `specs/005-rust-crate-rename/evidence/`. Every evidence file passes through
   `tooling/speckit/bin/redact-sandbox-paths.sh --in-place` before it is committed, and the evidence commit's
   acceptance is a hygiene run with no finding beyond the base findings and no `[old-crate-name]` finding. No
   production code changes in this phase.

## Risks

- **Concurrent edits to `crates/kitty-*`** (006, #20, #21): mitigated by precondition 2; 006's artifacts already use
  the new names.
- **Mission 014 lands without the amended scope** (plants as Node-suite files, `ERR_MODULE_NOT_FOUND` counted as a
  base red, amendment 4's uncoded `env!("CARGO_BIN_EXE_<bin>")` error counted as compile-red): tdd-check would fail
  phases 1 and 4 as `uncovered`, phase 3's check 2 and phase 2's check 2. Mitigated by precondition 4;
  the case returns to the operator before phase 1.
- **A checked name in a file the inventory missed** (generated files, new files from `main` merges): the FR-012 tree
  test and the hygiene gate catch it on every merge of `main`.
- **A workspace import in the new check**: the hygiene job runs with no `node_modules` (`yaml` and `ajv` from the
  locked fetch, docs/ci.md), so a local run after `pnpm install` would hide it. The new modules import Node built-ins
  only (R4, R5), and quickstart §5 runs the hygiene commands as CI does; CI is the authority.
- **Triage 011 not yet on `main`**: the hygiene gate is red on its operator-id findings; each phase is judged against
  the base findings (precondition 3), and the mission does not merge until the gate is fully green (SC-006).

## Complexity Tracking

None.
