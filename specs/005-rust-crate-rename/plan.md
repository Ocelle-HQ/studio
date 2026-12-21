# Implementation Plan: Rust crate rename to the studio- prefix

**Branch**: `claude/w1-design-rust-005-rename` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-rust-crate-rename/spec.md` (spec gate approved at e070e8a)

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
3. Landing (not implementation) waits for triage 011 on `main` and a green hygiene gate on the branch head (SC-006).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How the plan meets it | Status |
| --- | --- | --- |
| III Cross-runtime contracts | No contract string changes: `ConnectionState` values, the OpenAPI document, fixtures and SSE frames are untouched. The stub headers are a dev-only selection convention, renamed per the spec. | Pass |
| VI Naming (`studio-` prefix, not piecemeal) | All four packages and every crate-owned name renamed together (spec Assumptions; operator Q3). Screen copy under the Q4 ruling stays out of scope. | Pass |
| VII Hygiene gate green before merge | Landing waits for triage 011 and a green hygiene gate (precondition 3). The FR-012 check extends the same gate. | Pass |
| VIII Test-first | Each phase opens with a red commit: the workspace test (phase 1), renamed name tests plus old-name tests (phase 2), the FR-012 check's tests including a tree test (phase 3). Phase 4 is plant and evidence work proved by the plant legs. No `tdd-exempt.md` needed. | Pass |
| Governance inputs (plants, hygiene lists) | Plants retargeted and re-proved (FR-008, SC-003); the hygiene plant gains one leg (FR-012). The exclusion set is closed and named by path (research R4). | Pass |

Post-design re-check (after Phase 1 artifacts): unchanged, no violations, Complexity Tracking empty.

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
  Cargo.toml                       # name, [[bin]] studio-fake-service, dev-dep studio-stub
  src/bin/studio-fake-service.rs   # moved from src/bin/kitty-fake-service.rs
  src/discovery.rs                 # SERVICE_VAR = STUDIO_MISSION_STATUS_SERVICE
  src/supervisor/spawner.rs        # thread name studio-core-spawner
  tests/workspace.rs               # pins the four new names and paths
  tests/discovery.rs               # + old variable ignored (US2-4)
  tests/common/{mod.rs,claims.rs}  # studio-core-* temp and claim dirs
  tests/supervision.rs             # STUDIO_SUPERVISION_TEST_HOST_ROOT, CARGO_BIN_EXE_studio-fake-service
crates/studio-stub/                # moved from crates/kitty-stub (git mv)
  Cargo.toml                       # name, [[bin]] studio-stub, dev-dep studio-core
  src/lib.rs                       # x-studio-stub-fixture / x-studio-stub-example
  src/main.rs                      # <project-root>/.studio-stub/fixtures
  tests/{select,routes}.rs         # + old header has no effect (US2-2)
  tests/binary.rs                  # + default dir is .studio-stub, .kitty-stub not read (US2-3)
apps/desktop/src-tauri/            # package studio-desktop; doc comment "Ocelle Studio (desktop)"
apps/dashboard/server/             # package studio-dashboard; doc comment "Ocelle Studio (dashboard)"
gates/plants/rust/plant.json       # targets under crates/studio-core
gates/plants/hygiene/plant.json    # caret-pin target crates/studio-core/Cargo.toml; + old-crate-name leg
scripts/hygiene/crate-names.mjs    # NEW: the FR-012 check (checked names, exclusions, allowed forms)
scripts/hygiene/crate-names.test.mjs # NEW: its tests
scripts/hygiene/index.js           # imports the new test file
scripts/check-hygiene.mjs          # runs the check over the files it already lists
scripts/hygiene/legacy-refs.mjs    # CODE_FILES paths → crates/studio-*; LEGACY untouched
README.md, docs/ci.md, .gitattributes, scripts/contract/generate.mjs,
packages/mission-shell/src/client/fixture.ts, packages/mission-shell/README.md   # FR-009 / FR-013 edits
```

**Structure Decision**: The packages keep their places except the two crate directories, which move. The FR-012
check is a new hygiene module beside the existing ones (`cargo-pins.mjs`, `rust-toolchain.mjs`) and runs inside
`pnpm hygiene`, so the hygiene gate and its plant prove it (research R5).

## Phases (for /speckit-tasks)

Each phase opens with a red commit and ends with the rust and hygiene gates green on the phase head, except where a
phase notes otherwise. Tasks name files and acceptance checks only; they are profile-neutral.

1. **Packages and paths (US1; FR-001, FR-002, FR-008 paths).** Red: `tests/workspace.rs` pins the four new names and
   paths (fails on the old tree). Green: `git mv` both crate directories and the fake-service source file; root
   members; four package names; path dependencies; `use kitty_core`/`kitty_stub` → `studio_*`; `Cargo.lock`
   (R3); rust and hygiene plant targets; `CODE_FILES` paths. Moved files carry only the edits this phase needs, so
   rename detection holds (R2).
2. **Owned names (US2; FR-003 to FR-006a).** Red: the existing tests' inputs and expectations switch to the new
   binary, variable, header, directory and prefix names, and the old-name tests are added (old header has no effect,
   `.kitty-stub/fixtures` is not read, the old variable is ignored); old names in tests are assembled from parts so
   no checked name is committed (R6). Green: the code constants, the `[[bin]]` names, the thread and temp prefixes.
3. **The FR-012 check and the sweep (US1-4, US3-4, US4; FR-009 to FR-013).** Red: `crate-names.test.mjs` with the
   matcher cases (R4, R5) and one tree test that runs the check over the repository's file list, which fails listing
   every remaining file and line. Green: wire the check into `check-hygiene.mjs` and `index.js`; edit the README,
   `docs/ci.md`, crate docs and comments, host doc comments, `.gitattributes`, `scripts/contract/generate.mjs`,
   `packages/mission-shell/src/client/fixture.ts` and `packages/mission-shell/README.md`; reword mission references to
   the FR-013 forms; rewrite bare `contracts/kitty-core-api.md` citations to the record path; README note on the
   removed names (FR-011).
4. **Plant leg and proof (US3; FR-008, FR-012 plant leg, SC-002 to SC-005).** Add the hygiene plant leg (generated
   untracked file, R7); run every rust and hygiene plant leg; record the test-list comparison (SC-002), the
   `vendor`/`kitty-specs`/`.kittify` byte check (SC-004), the rename-detection check (R2) and the README command run
   (SC-005) as evidence under `specs/005-rust-crate-rename/evidence/`. No production code changes in this phase.

## Risks

- **Concurrent edits to `crates/kitty-*`** (006, #20, #21): mitigated by precondition 2; 006's artifacts already use
  the new names.
- **A checked name in a file the inventory missed** (generated files, new files from `main` merges): the FR-012 tree
  test and the hygiene gate catch it on every merge of `main`.
- **Hygiene gate not runnable locally without `pnpm install`**: run it after `pnpm install --frozen-lockfile`; CI is
  the authority.

## Complexity Tracking

None.
