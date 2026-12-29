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
stays governance-security. Operator answers to spec check 1, relayed by the orchestrator on 2026-12-21: (SPEC-1-04)
the mission-shell brand copy is left to the Ocelle migration; (SPEC-1-07) mission 005 lands only after triage 011 is
on main and the hygiene gate is green on this mission's branch, with no exception to constitution VII. Operator
decision at plan squad round 1 (PLAN-CORRECTNESS-1-006, option b): SC-005 covers the README's stub commands that can
run today; the README line that points a host at a service is not run until a host reads the variable (#20) and is
reworded so it does not read as a runnable command."

**Triage**: `triage/005-rust-crate-rename.md` (mission, governance-security, approved). Issue: #6 (crate part only).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Host developers build on studio-named crates (Priority: P1)

A developer starting the desktop host (#20) or the dashboard host (#21) depends on the shared core and the service
stand-in by their Studio names, and finds no Kitty name left in the crates, the workspace or the commands the README
gives them.

**Why this priority**: The hosts are about to build on these crates. Renaming after they do would touch every host
file a second time; constitution VI requires crates to carry the `studio-` prefix.

**Independent Test**: In a clean checkout, build and test the workspace using only the new package names, and search
the repository for the checked names of FR-012: the build and tests pass and the search finds nothing outside the
exclusions of FR-010 and the allowed forms of FR-013.

**Acceptance Scenarios**:

1. **Given** a clean checkout of the mission branch, **When** the workspace members are listed, **Then** they are
   exactly `studio-core`, `studio-stub`, `studio-desktop` and `studio-dashboard`, at `crates/studio-core`,
   `crates/studio-stub`, `apps/desktop/src-tauri` and `apps/dashboard/server`.
2. **Given** the renamed workspace, **When** the Rust gate runs (format check, lints with warnings as errors, all
   tests), **Then** it passes: every test present on the base commit is still present (under its renamed name where the
   rename touched it) and passes, none is newly skipped or ignored, and the new tests that the changed names require
   (User Story 2, scenarios 2 to 4, and the FR-012 check) are present and pass.
3. **Given** the renamed workspace, **When** the Rust gate and the FR-012 check run, **Then** every crate, host and
   test that uses the core or the stub library names it `studio_core` or `studio_stub` and compiles (shown by the
   Rust gate passing), the workspace test pins the four new package names and paths, and no workspace file names
   `kitty_core` or `kitty_stub` (shown by the FR-012 check passing). No separate compile-fail test is added.
4. **Given** the repository outside the exclusions of FR-010, **When** it is searched for the checked names of
   FR-012, **Then** the only matches are the allowed mission references of FR-013.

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
3. **Given** the head of the mission branch, rebased onto or merged with a `main` that contains triage 011, **When**
   the hygiene gate runs, **Then** it passes (exit 0) with no finding; the mission does not merge before that.
4. **Given** a checked name of FR-012 planted in a file outside the exclusions of FR-010 and not in an allowed form
   of FR-013, **When** the gate that runs the FR-012 check runs, **Then** it fails and names the file and line; that
   gate's plant gains a leg that plants such a name, so the proof shows the check turning red.

---

### User Story 4 - Docs and history read correctly (Priority: P2)

A reader of the README, the CI documentation and the crate documentation sees the new crate, binary, header,
directory and variable names and the hosts' product name, while the historical mission records keep the names they
were written with.

**Why this priority**: Stale commands in the README break the first thing a new contributor runs; rewriting history
records would falsify them.

**Independent Test**: Run the README's stub commands as written on the mission branch, substituting each
placeholder as the quickstart defines; check that `kitty-specs/` and `.kittify/` are byte-identical to the base
commit.

**Acceptance Scenarios**:

1. **Given** the README's commands for building, starting and reading from the stub (including starting it as the
   service with the two launch options), **When** they are run as written on a clean checkout with each placeholder
   substituted, **Then** each exits 0 (a long-running stub exits 0 when stopped by SIGTERM) and the stub answers a
   read. The README's line that points a host at a service through `STUDIO_MISSION_STATUS_SERVICE` is worded as a
   description, not a runnable command, and is not run: no host reads the variable until #20; the variable is proved
   by the test of User Story 2, scenario 4.
2. **Given** `kitty-specs/`, `.kittify/` and `vendor/`, **When** compared with the base commit, **Then** they are
   unchanged.
3. **Given** the README and crate documentation, **When** they name the hosts, **Then** they call them Ocelle Studio
   (desktop) and Ocelle Studio (dashboard) per ADR-0089, not Kitty Desktop and Kitty Dashboard, except the mission-shell
   README lines that document the shell's rendered brand copy, which stays unchanged (FR-010).

### Edge Cases

- A developer's local scripts or shell profile still set `KITTY_MISSION_STATUS_SERVICE` or send `X-Kitty-Stub-*`
  headers: the old names have no effect (no alias); the README states the new names and that the old ones were
  removed.
- An existing local `<project-root>/.kitty-stub/fixtures` directory is not read; the README says to rename it.
- Build caches and `target/` hold artifacts under the old names: a clean build must not depend on them (the gates run
  from a clean state in CI).
- Git history: after the move, each moved file's history stays readable with `git log --follow` (how the commits are
  laid out to achieve this is a plan decision).
- Another open branch (the #31 mission, the hosts #20 and #21, op 004 for #62) edits `crates/kitty-*`: this mission
  starts from `main` after op 004 (#62) has merged, and nothing else in the lane edits `crates/kitty-*` while it is
  open.
- References to the historical *mission* name a record, not the crate; they are kept only in the forms FR-013 allows.
- Spec Kit records (`specs/`, `ops/`, `triage/`), including this mission's own and those that land before or after
  it, keep the names they were written with (FR-010). A record that names an old package in a command (for example
  op 004's `repro/loop.sh`, which sets `pkg=kitty-core`) is not updated and describes the tree it was written for.
- "Spec Kitty core" names the upstream project's repository, not the crate; it is not a checked name (FR-012).
- Doc comments that cite the mission's contract by a bare relative path (`contracts/kitty-core-api.md`) point at a
  file that exists only inside the record; they are rewritten to cite it by its record path (FR-013).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The crate directories MUST move from `crates/kitty-core` to `crates/studio-core` and from
  `crates/kitty-stub` to `crates/studio-stub`, with the workspace membership updated to the new paths.
- **FR-002**: The packages MUST be named `studio-core`, `studio-stub`, `studio-desktop` (at `apps/desktop/src-tauri`)
  and `studio-dashboard` (at `apps/dashboard/server`); the library names follow the package names
  (`studio_core`, `studio_stub`), and every dependency and import uses them.
- **FR-003**: The stub's binary MUST be `studio-stub`, and the core's test-only fake service binary MUST be
  `studio-fake-service`.
- **FR-004**: The environment variables owned by the crates MUST be renamed from the `KITTY_` prefix to the `STUDIO_`
  prefix (`KITTY_MISSION_STATUS_SERVICE` → `STUDIO_MISSION_STATUS_SERVICE`, `KITTY_SUPERVISION_TEST_HOST_ROOT` →
  `STUDIO_SUPERVISION_TEST_HOST_ROOT`; on the base commit these are the only `KITTY_*` variables the crates and their
  tests read or set), with no fallback to the old names.
- **FR-005**: The stub's selection headers MUST be `X-Studio-Stub-Example` and `X-Studio-Stub-Fixture`
  (case-insensitive as HTTP headers are), with unchanged selection semantics, and the old headers MUST NOT be
  recognised.
- **FR-006**: The stub's default fixtures directory under a project root MUST be `.studio-stub/fixtures`, and the old
  directory MUST NOT be read.
- **FR-006a**: The thread-name and temporary-directory prefixes the crates and their tests use MUST move from the
  `kitty-core` / `kitty-stub` prefixes to `studio-core` / `studio-stub` (for example the core's spawner thread, the
  test port-claim directory and the per-test and stub-test temporary directories).
- **FR-007**: The crates' behaviour other than these names MUST NOT change: every existing test still passes with only
  the names in its inputs and expectations updated, no test is removed, skipped or weakened, and the only tests added
  are those that prove the changed names (old names have no effect, FR-004 to FR-006) and the tests of the FR-012
  check. No compile-fail test is added: the old library names are shown absent by the Rust gate and the FR-012 check
  (User Story 1, scenario 3).
- **FR-008**: The rust and hygiene gate plants and the hygiene tooling's file lists MUST name the new paths, and each
  plant MUST still turn its gate red on the mission branch.
- **FR-009**: Every file tracked in the repository outside the exclusions of FR-010 that names the crates, the
  binaries, the headers, the directory, the variables or the prefixes MUST use the new names: the README,
  `docs/ci.md`, the crate documentation, the placeholder hosts' documentation comments, and code comments, scripts,
  configuration and test-support files (for example `.gitattributes`, `scripts/contract/generate.mjs`,
  `packages/mission-shell/src/client/fixture.ts` and `packages/mission-shell/README.md`). The prose names "Kitty
  core" and "Kitty stub" become "Studio core" and "Studio stub". Documentation that names the hosts ("Kitty
  Desktop", "Kitty Dashboard") MUST call them Ocelle Studio (desktop) and Ocelle Studio (dashboard). FR-009 does not
  apply to anything FR-010 excludes: in particular it does not apply to the Spec Kit records, the mission-ui host
  product names or the mission-shell brand copy.
- **FR-010**: The FR-012 check excludes exactly the following, and nothing else. Except where an item says
  otherwise, this mission MUST NOT change them.
  1. `kitty-specs/`, `.kittify/` and `vendor/`, entirely.
  2. The Spec Kit records under `specs/`, `ops/` and `triage/`, entirely: this mission's own records (which its flow
     adds to: plan, tasks, reviews and evidence) and the records of every other unit, whether they land before or
     after this mission (for example op 004's `ops/004-supervisor-exit-race/` with its `repro/loop.sh`, and triage
     006 and 007). This mission MUST NOT rewrite old names in the records of other units: a bound record would stop
     matching the digest it was judged on.
  3. In `scripts/hygiene/legacy-refs.mjs`, the legacy-reference table (`LEGACY`), whose entries 19 and 38 describe
     the historical kitty-core mission and its follow-ups.
  4. In `scripts/hygiene/rules.mjs` and `scripts/hygiene/hygiene.test.mjs`, the lowercase name `kitty-desktop` in the
     hygiene allow-list entry, and its test, that quote the vendored listbox example of `vendor/` (where it is a
     fictional folder name of the upstream example, not the crate).
  5. In `packages/mission-ui/`, the host product names (group C of FR-012) only: the screens' copy, the shell
     element's brand fallback, and their documentation comments, stories, tests and generated element manifest
     (renamed screen by screen during the Ocelle migration, operator ruling Q4). The other checked names (groups A
     and B) are checked there.
  6. In `packages/mission-shell/src/ui/copy.ts`, `packages/mission-shell/test/shell/banners.test.ts` and
     `packages/mission-shell/README.md`, the exact lowercase strings `kitty desktop` and `kitty dashboard` only: the
     shell's rendered brand copy, its test and the README line that documents it (left to the Ocelle migration,
     operator answer to SPEC-1-04). Other host product names in those files, such as "Kitty Desktop, Kitty
     Dashboard" in the README's opening line, are renamed under FR-009.
  7. The files that define the FR-012 check's list of checked names, the tests of that check, and the plant leg of
     FR-012. The plan names these files by path; no other file may be added to this exclusion.

  The following also MUST NOT change; they contain no checked name, so they need no exclusion: the hygiene constants
  about `kitty-specs/` and Spec Kitty (`KITTY_RECORD` and `KITTY_FILE` in `scripts/hygiene/rules.mjs`, `SPEC_KITTY`
  and `SPEC_KITTY_DESIGN` in `scripts/hygiene/legacy-refs.mjs`), and the names `spec-kitty` and Spec Kitty, which name
  the upstream project.
- **FR-011**: The README MUST state the renamed environment variable, headers and default directory and that the old
  names were removed without an alias.
- **FR-012**: A check that runs in an existing gate MUST fail, naming the file and line, if a checked name appears in
  a file tracked by Git outside the exclusions of FR-010, in any form other than those FR-013 allows, so the rename
  cannot regress silently. That gate's plant MUST gain a leg proving the check turns the gate red. The checked names
  are exactly:
  - **Group A (crate, binary, header, directory and prefix names, and the prose crate names)**: the word `kitty`
    followed by a separator and then `core`, `stub` or `fake`, matched case-insensitively. The separator is one `-`,
    one `_`, or a run of spaces and tabs that may include one line break (so wrapped prose is caught). The match may
    be followed by anything (so `kitty-core-test-ports`, `.kitty-stub`, `X-Kitty-Stub-Example`, `kitty_core`,
    `kitty-fake-service` and "Kitty core" all match). `kitty` must not be preceded by a letter or a digit.
  - **Group B (environment variables)**: `KITTY_MISSION_STATUS_SERVICE` and `KITTY_SUPERVISION_TEST_HOST_ROOT`,
    matched case-sensitively.
  - **Group C (host product and placeholder crate names)**: the word `kitty` followed by a separator, as in group A,
    and then `desktop` or `dashboard`, matched case-insensitively (so `kitty-desktop`, `kitty-dashboard`, "Kitty
    Desktop", "Kitty Dashboard" and "kitty desktop" all match).

  A match of group A or C whose `kitty` is immediately preceded by `spec` and one separator (case-insensitively, for
  example "Spec Kitty core") names the upstream project and is not a checked name.
- **FR-013**: Outside the exclusions of FR-010, a reference to the historical kitty-core mission MAY contain an old
  crate-owned name only in one of these forms, which are the only exceptions the FR-012 check accepts: (a) the
  record path `kitty-specs/kitty-core-01M50D10` or a path below it; (b) the phrase "the kitty-core mission" (with
  any run of spaces and tabs, or one line break, between its words), the description of that record given by the
  hygiene legacy-reference table. Any other reference to the mission (for
  example "the mission-shell and kitty-core missions") MUST be reworded into one of these forms, and citations of
  the mission's contract by the bare relative path `contracts/kitty-core-api.md` MUST be rewritten to its record path
  `kitty-specs/kitty-core-01M50D10/contracts/kitty-core-api.md`.

### Key Entities

- **Workspace member**: a crate in the Cargo workspace, identified by its package name and its path.
- **Crate-owned name**: a name defined by one of the crates and used by other code or by people: package, library,
  binary, environment variable, HTTP header, default directory, thread-name prefix, temporary-directory prefix, and
  the prose name of the crate in documentation.
- **Checked name**: a string the FR-012 check rejects outside the FR-010 exclusions and the FR-013 forms; the closed
  list is groups A to C of FR-012 (the crate-owned names plus the hosts' old product names).
- **Spec Kit record**: a file under `specs/`, `ops/` or `triage/` written by the flow for one unit (a mission, op or
  triage); it keeps the names it was written with.
- **Gate plant**: a deliberately broken input that a gate's proof applies to a named file to show that the gate turns
  red.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A search of the files tracked by Git outside the FR-010 exclusions for the checked names of FR-012
  returns 0 matches other than the allowed forms of FR-013, and the FR-012 check enforces it.
- **SC-002**: On the mission branch, 100% of the tests present on the base commit are still present (matched by their
  renamed names) and pass, 0 are newly skipped or ignored, and 100% of the tests added for the changed names pass.
- **SC-003**: Every rust and hygiene plant (100%) still turns its gate red, and every hygiene list entry (100%) names
  an existing path.
- **SC-004**: `kitty-specs/`, `.kittify/` and `vendor/` differ from the base commit in 0 files.
- **SC-005**: Each of the README's stub commands (build, start, start as the service, and the reads against it), run
  as written on a clean checkout of the mission branch with each placeholder substituted as the quickstart defines,
  exits 0, and the stub started that way answers a read. The README's host line is recorded as not run until #20
  (no host reads `STUDIO_MISSION_STATUS_SERVICE` yet); the variable is proved by the User Story 2, scenario 4 test.
- **SC-006**: The hygiene gate exits 0 on the head of the mission branch before it merges.

## Assumptions

- No crate is published (`publish = false` workspace-wide) and nothing outside this repository depends on the old
  names, so the old names are removed without aliases or a deprecation period.
- The exact new names follow mechanically from the old ones (`kitty` → `studio` in identifiers, `Kitty` → `Studio` in
  headers, `KITTY_` → `STUDIO_` in variables); the hosts' product name is Ocelle Studio per ADR-0089.
- Precondition, checked before implementation starts: op 004 (`ops/004-supervisor-exit-race`, #62, the supervisor
  exit race) has merged to `main` and removed the "Known flake" paragraph (which names `kitty-core`) from
  `docs/ci.md`. If it has not, implementation does not start; this mission does not touch that paragraph. At the
  time of spec check 2, the head of op 004's branch still held the paragraph, so the precondition was not yet met:
  if op 004 merges with the paragraph in place, the case goes back to the operator before this mission's
  implementation starts.
- Ordering dependency (operator answer to SPEC-1-07): this mission lands only after triage 011 (the operator-id
  hygiene change) is on `main` and the hygiene gate is green on this mission's branch. There is no exception to
  constitution VII.
- Constitution VI's "not piecemeal" is satisfied for the crates by renaming all four Rust packages and their owned
  names together; the screen renames are governed by the operator's ruling Q4 and the #52 amendment, outside this
  mission.
