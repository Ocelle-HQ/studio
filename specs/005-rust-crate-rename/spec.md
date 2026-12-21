# Feature Specification: Rust crate rename to the studio- prefix

**Feature Branch**: `claude/w1-design-rust-005-rename`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Rename the Rust crates kitty-core to studio-core and kitty-stub to studio-stub, with the
Kitty names they own (library name, fake-service binary, KITTY_* environment variables, X-Kitty-Stub-* headers, the
.kitty-stub default directory), and every path that refers to them (workspace, plants, hygiene lists, docs); the crate
part of #6 only, per triage 005. Operator decisions relayed by the orchestrator on 2026-12-21: (Q3) the host
placeholder crates kitty-desktop (apps/desktop/src-tauri) and kitty-dashboard (apps/dashboard/server) are renamed to
the studio- prefix in this mission too; (Q4) renaming the #6 screen elements and events screen by screen during the
Ocelle migration is allowed, and constitution VI is amended in the #52 governance mission, not here; (Q2) the class
stays governance-security."

**Triage**: `triage/005-rust-crate-rename.md` (mission, governance-security, approved). Issue: #6 (crate part only).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Host developers build on studio-named crates (Priority: P1)

A developer starting the desktop host (#20) or the dashboard host (#21) depends on the shared core and the service
stand-in by their Studio names, and finds no Kitty name left in the crates, the workspace or the commands the README
gives them.

**Why this priority**: The hosts are about to build on these crates. Renaming after they do would touch every host
file a second time; constitution VI requires crates to carry the `studio-` prefix.

**Independent Test**: In a clean checkout, build and test the workspace using only the new package names, and search
the Rust workspace for the old crate-owned names: the build and tests pass and the search finds nothing outside the
excluded history.

**Acceptance Scenarios**:

1. **Given** a clean checkout of the mission branch, **When** the workspace members are listed, **Then** they are
   exactly `studio-core`, `studio-stub`, `studio-desktop` and `studio-dashboard`, at `crates/studio-core`,
   `crates/studio-stub`, `apps/desktop/src-tauri` and `apps/dashboard/server`.
2. **Given** the renamed workspace, **When** the Rust gate runs (format check, lints with warnings as errors, all
   tests), **Then** it passes with the same number of tests as on the base commit, none skipped or ignored that were
   not before.
3. **Given** the renamed workspace, **When** a host-side test depends on the core library by its new library name,
   **Then** it compiles; **When** it uses the old library name, **Then** it does not.
4. **Given** the repository outside the excluded paths (FR-010), **When** it is searched for the crate-owned Kitty
   names listed in FR-002 to FR-006, **Then** there are no matches.

---

### User Story 2 - Stub and service names follow the crates (Priority: P1)

A developer running the service stand-in or pointing a host at a service binary uses Studio-named options: the
stub binary, its selection headers, its default fixtures directory and the environment variable that names the
service.

**Why this priority**: These names are part of the crates' outward behaviour. Renaming the crates without them would
leave the rename piecemeal and force a second breaking change later.

**Independent Test**: Run the stub by its new binary name, request a vendored example and a fixture with the new
headers, start it with only a project root, and point the core at a service through the new environment variable.

**Acceptance Scenarios**:

1. **Given** the stub built from the renamed crate, **When** a read is sent with `X-Studio-Stub-Example:
   <Schema>.<name>` or `X-Studio-Stub-Fixture: <name>`, **Then** the stub selects that example or fixture exactly as
   the old headers did, including the rule that the fixture header wins when both are sent.
2. **Given** the stub, **When** a read is sent with only an old `X-Kitty-Stub-*` header, **Then** the header has no
   effect: the stub answers exactly as for the same request with no selection header (the route's default example).
3. **Given** the stub started with a project root and no fixtures option, **When** it loads fixtures, **Then** it
   reads `<project-root>/.studio-stub/fixtures`, and not `.kitty-stub/fixtures`.
4. **Given** a host process with `STUDIO_MISSION_STATUS_SERVICE` set to an absolute path, **When** the core resolves
   the service to start, **Then** it uses that path in the same position of the resolution order the old variable
   held; **Given** only `KITTY_MISSION_STATUS_SERVICE` is set, **Then** it is ignored.
5. **Given** the core's integration tests, **When** they run the test-only fake service, **Then** it is built and
   started under the name `studio-fake-service`.

---

### User Story 3 - Gates and hygiene keep proving themselves after the move (Priority: P1)

A maintainer relies on the rust and hygiene gates and their plants (deliberately broken inputs that must turn a gate
red) to keep working after the crates move, and on the hygiene tooling's file lists to cover the moved files.

**Why this priority**: This mission edits governance inputs (gate plants, hygiene file lists). A plant that points
at a path that no longer exists, or a hygiene list that silently stops covering a file, weakens what may merge
without any test turning red. This is why the change is classed governance-security.

**Independent Test**: Run each gate's proof (the plant legs) on the mission branch: every plant still turns its gate
red, the clean tree is green, and the hygiene lists name only paths that exist.

**Acceptance Scenarios**:

1. **Given** the rust and hygiene gate plants, **When** their proof legs run on the mission branch, **Then** each
   plant applies to an existing file and turns its gate red, and the unplanted tree is green.
2. **Given** the hygiene tooling's code-file lists, **When** they are checked, **Then** every listed path exists in
   the tree, and every file that was listed under a `crates/kitty-*` path before is listed under its new path.
3. **Given** the hygiene gate, **When** it runs on the mission branch, **Then** it reports no finding that it did not
   report on the base commit (findings from records the orchestrator has declared a known dependency excepted).

---

### User Story 4 - Docs and history read correctly (Priority: P2)

A reader of the README, the CI documentation and the crate documentation sees the new crate, binary, header,
directory and variable names and the hosts' product name, while the historical mission records keep the names they
were written with.

**Why this priority**: Stale commands in the README break the first thing a new contributor runs; rewriting history
records would falsify them.

**Independent Test**: Follow the README's stub and service commands verbatim on the mission branch; check that
`kitty-specs/` and `.kittify/` are byte-identical to the base commit.

**Acceptance Scenarios**:

1. **Given** the README's commands for building and running the stub and pointing a host at a service, **When**
   they are run as written, **Then** they work with the new names.
2. **Given** `kitty-specs/`, `.kittify/` and `vendor/`, **When** compared with the base commit, **Then** they are
   unchanged.
3. **Given** the README and crate documentation, **When** they name the hosts, **Then** they call them Ocelle Studio
   (desktop) and Ocelle Studio (dashboard) per ADR-0089, not Kitty Desktop and Kitty Dashboard.

### Edge Cases

- A developer's local scripts or shell profile still set `KITTY_MISSION_STATUS_SERVICE` or send `X-Kitty-Stub-*`
  headers: the old names have no effect (no alias); the README states the new names and that the old ones were
  removed.
- An existing local `<project-root>/.kitty-stub/fixtures` directory is not read; the README says to rename it.
- Build caches and `target/` hold artifacts under the old names: a clean build must not depend on them (the gates run
  from a clean state in CI).
- Git history: the directory move and the content edits are separate commits so that rename detection keeps each
  file's history readable (`git log --follow`).
- Another open branch (the #31 mission, the hosts #20 and #21, op 001 for #62) edits `crates/kitty-*`: this mission
  starts from `main` after op 001 (#62) has merged, and nothing else in the lane edits `crates/kitty-*` while it is
  open.
- References to the historical *missions* ("the kitty-core mission", `kitty-specs/kitty-core-01M50D10`) name a
  record, not the crate, and stay as they are.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The crate directories MUST move from `crates/kitty-core` to `crates/studio-core` and from
  `crates/kitty-stub` to `crates/studio-stub`, with the workspace membership updated to the new paths.
- **FR-002**: The packages MUST be named `studio-core`, `studio-stub`, `studio-desktop` (at `apps/desktop/src-tauri`)
  and `studio-dashboard` (at `apps/dashboard/server`); the library names follow the package names
  (`studio_core`, `studio_stub`), and every dependency and import uses them.
- **FR-003**: The stub's binary MUST be `studio-stub`, and the core's test-only fake service binary MUST be
  `studio-fake-service`, with its source file named after it.
- **FR-004**: The environment variables owned by the crates MUST be renamed from the `KITTY_` prefix to the `STUDIO_`
  prefix (`KITTY_MISSION_STATUS_SERVICE` → `STUDIO_MISSION_STATUS_SERVICE`, `KITTY_SUPERVISION_TEST_HOST_ROOT` →
  `STUDIO_SUPERVISION_TEST_HOST_ROOT`, and any other `KITTY_*` variable the crates read or set), with no fallback to
  the old names.
- **FR-005**: The stub's selection headers MUST be `X-Studio-Stub-Example` and `X-Studio-Stub-Fixture`
  (case-insensitive as HTTP headers are), with unchanged selection semantics, and the old headers MUST NOT be
  recognised.
- **FR-006**: The stub's default fixtures directory under a project root MUST be `.studio-stub/fixtures`, and the old
  directory MUST NOT be read.
- **FR-007**: The crates' behaviour other than these names MUST NOT change: the same tests pass with only the names in
  their inputs and expectations updated, and no test is removed, skipped or weakened.
- **FR-008**: The rust and hygiene gate plants and the hygiene tooling's file lists MUST name the new paths, and each
  plant MUST still turn its gate red on the mission branch.
- **FR-009**: The README, `docs/ci.md`, the crate documentation, the placeholder hosts' documentation comments, and
  code comments or test-support files elsewhere in the repository that name the crates, the binaries, the headers,
  the directory or the variables MUST use the new names; documentation that names the hosts MUST call them Ocelle
  Studio (desktop) and Ocelle Studio (dashboard).
- **FR-010**: The following MUST NOT change: `kitty-specs/`, `.kittify/`, `vendor/`; references to the historical
  kitty-core mission and its record; hygiene constants about `kitty-specs/` and spec-kitty (for example the patterns
  for `kitty-specs/` records and the upstream `spec-kitty` issue lists); the screens' user-facing copy and its tests
  in `packages/mission-ui` (renamed screen by screen during the Ocelle migration, operator ruling Q4); the names
  `spec-kitty` and Spec Kitty, which name the upstream project.
- **FR-011**: The README MUST state the renamed environment variable, headers and default directory and that the old
  names were removed without an alias.
- **FR-012**: A check that runs in an existing gate MUST fail if a crate-owned Kitty name (FR-002 to FR-006) reappears
  outside the paths excluded by FR-010, so the rename cannot regress silently.

### Key Entities

- **Workspace member**: a crate in the Cargo workspace, identified by its package name and its path.
- **Crate-owned name**: a name defined by one of the crates and used by other code or by people: package, library,
  binary, environment variable, HTTP header, default directory.
- **Gate plant**: a deliberately broken input that a gate's proof applies to a named file to show that the gate turns
  red.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A search of the repository outside the FR-010 exclusions for the crate-owned Kitty names returns 0
  matches, and the FR-012 check enforces it.
- **SC-002**: The rust gate on the mission branch runs the same number of tests as on the base commit, and 100% of
  them pass.
- **SC-003**: Every rust and hygiene plant (100%) still turns its gate red, and every hygiene list entry (100%) names
  an existing path.
- **SC-004**: `kitty-specs/`, `.kittify/` and `vendor/` differ from the base commit in 0 files.
- **SC-005**: A contributor following the README's stub and service commands verbatim succeeds on the first attempt.

## Assumptions

- No crate is published (`publish = false` workspace-wide) and nothing outside this repository depends on the old
  names, so the old names are removed without aliases or a deprecation period.
- The exact new names follow mechanically from the old ones (`kitty` → `studio` in identifiers, `Kitty` → `Studio` in
  headers, `KITTY_` → `STUDIO_` in variables); the hosts' product name is Ocelle Studio per ADR-0089.
- Op 001 (#62, the supervisor exit race) merges before this mission starts implementation and removes the "Known
  flake" paragraph from `docs/ci.md`; this mission does not touch that paragraph.
- The orchestrator has declared hygiene findings from flow records that contain the operator id a known dependency
  until triage 011 lands on `main`; they are not findings of this mission.
- Constitution VI's "not piecemeal" is satisfied for the crates by renaming all four Rust packages and their owned
  names together; the screen renames are governed by the operator's ruling Q4 and the #52 amendment, outside this
  mission.
