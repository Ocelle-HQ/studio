# Feature Specification: Typed Studio preferences, tool status and host capabilities

**Feature Branch**: `claude/030-tool-vocabulary`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Mission tool-vocabulary per triage 030 for #73: define the Studio-owned, host-neutral
contract for a preferences snapshot with scoped patch/reset (application, device, project ownership, defaults and
absent values), tool observations (identity, purpose, source, optional version, availability, reason, last check,
permitted actions; optional CLI versus required service, untested versus success, contract mismatch versus missing
binary) and explicit host capabilities on ShellHost (desktop, loopback dashboard, fixture; absent capabilities keep
existing callers working with a safe fallback), with project and request identity for late-result rejection and
named screen intents with payload ownership and failure mapping; pair Rust (studio-core or a new owning crate) and
TypeScript types with one set of serialized fixtures under contracts/ and parity tests that fail on a changed fixture
or renamed field; fixtures only through testing entries; no screens, storage, process spawning, host wiring or
vendored Mission Status schema edits, so that mission 029 (#77, #78) can consume the vocabulary."

## Context

Settings screens (epic #70) are about to be built for two hosts that do not exist yet (desktop, mission 016;
loopback dashboard, mission 017) and for fixture stories. Today the shell has optional host members with a fallback
each (`ShellHost`, mission 009) and the Rust core has health types that describe only the Mission Status service
(`MissingReason`, `DegradedReason`). Without one shared vocabulary, each host and each screen would invent its own
idea of "tool missing", "can edit", "which project this answer is for" and "what a reset means".

This mission defines that vocabulary once, as a cross-runtime contract (constitution III): the same serialized
documents, read and written by Rust and by TypeScript, pinned by one set of fixtures and parity tests. It adds no
screen, storage, discovery, process spawning or host wiring.

The direct consumer is mission 029 (#77 settings entry and sidebar, #78 External tools screen). The section
"Consumer surface for mission 029" lists exactly what 029 can rely on.

## User Scenarios & Testing *(mandatory)*

The "users" of a contract are the people who build against it: a host author (desktop, dashboard), a screen or shell
author (mission 029), and a reviewer who must be able to trust that both runtimes agree.

### User Story 1 - Both runtimes agree on one pinned vocabulary (Priority: P1)

A contributor changes a field of the settings vocabulary on one side only (renames it in Rust, or edits a fixture
value). The test suites of both runtimes read the same fixture documents, so the change fails a parity test before
review, and the failure names the document and field.

**Why this priority**: Constitution III. Every other story is only worth something if the two runtimes cannot
drift silently.

**Independent Test**: Run the focused Rust and TypeScript test commands with no external tool installed: every
fixture decodes, re-encodes to the same canonical form and validates identically on both sides. Then apply the
documented control (rename one field in one runtime, or change one fixture value) and show the parity test fail.

**Acceptance Scenarios**:

1. **Given** the committed fixture set, **When** the Rust tests and the TypeScript tests run, **Then** each runtime
   decodes every valid fixture, re-encodes it to the canonical form committed beside it, and gets the same
   validation result (accepted, or the same error code) for every invalid fixture.
2. **Given** a field renamed in one runtime only, **When** the tests run, **Then** that runtime's parity test fails,
   naming the fixture and the field.
3. **Given** a fixture whose value is changed without updating its expected canonical form or expected result,
   **When** the tests run, **Then** both runtimes' parity tests fail.
4. **Given** a machine with none of Git, Spec Kitty, Mission Status or `specify` installed, **When** the tests run,
   **Then** they pass: no test spawns a process, opens a socket or reads outside the repository.

---

### User Story 2 - A host declares its capabilities, and an older host still works (Priority: P1)

A host author declares what the host can do (read settings, write settings, observe tools, test a tool, browse for
an executable, rescan) as data. The shell reads it through one guarded entry point. A host written before this
mission, which declares nothing, still mounts a mission exactly as today, and every settings action is treated as
not available.

**Why this priority**: #77 mounts settings actions by capability and #78 hides edit, browse and test controls in
dashboard mode. Both need this before anything else, and existing callers must not break.

**Independent Test**: With the shell's logic tests, mount a mission with (a) a host that has no capabilities member,
(b) one whose member throws or returns a malformed value, (c) the desktop, dashboard and fixture capability sets
from the fixtures. Check the resolved capability set in each case and that mounting behaves as before in (a) and
(b).

**Acceptance Scenarios**:

1. **Given** a host with no capabilities member, **When** a mission mounts, **Then** it mounts as it does today and
   the resolved capability set is empty (no settings action is available).
2. **Given** a host whose capabilities member throws, rejects, or returns something that does not decode, **When**
   the shell resolves capabilities, **Then** the result is the empty set, nothing is logged, and no error escapes
   to the screen.
3. **Given** a capability document that names a capability this version does not know, **When** it is decoded,
   **Then** the unknown name is ignored and the known names are kept (both runtimes agree on the result).
4. **Given** the dashboard capability fixture, **When** it is decoded, **Then** it grants reading only: no settings
   write, no tool test, no browse, no path edit, no rescan.

---

### User Story 3 - Tool observations say exactly what is wrong (Priority: P2)

A screen author shows the state of Git, the Spec Kitty CLI, the Mission Status service and the Spec Kit CLI from one
observation per tool. The observation keeps apart: required versus optional, service versus CLI, never checked
versus checked and fine, a binary that is missing versus one whose contract does not match, and which actions the
host permits. The Rust core's existing Mission Status health maps onto it without changing what it means.

**Why this priority**: #78's rows and SET-03/SET-04 depend on it; Diagnostics (#81) later reuses it.

**Independent Test**: Decode the `inventory-desktop`, `inventory-dashboard`, `degraded` and `optional-only`
inventory fixtures on both sides and check each row's fields; run the Rust mapping from every `MissingReason` and
`DegradedReason` variant and compare with the documented table.

**Acceptance Scenarios**:

1. **Given** the degraded fixture, **When** it is decoded, **Then** the Mission Status row is a required service that
   is unavailable with reason `not-found`, and a separate row is incompatible with reason `contract-mismatch`; the
   two are never the same state.
2. **Given** a tool that has never been checked, **When** it is observed, **Then** its availability is `untested` and
   it has no last-check time; it is never reported as `available`.
3. **Given** the optional-only fixture, **When** it is decoded, **Then** every required tool is available, at least
   one optional CLI is unavailable, and the derived viewing impact for that row is `reduced`, not `blocked`.
4. **Given** every combination of the core's `SupervisionState` and `DegradedReason` (with each `MissingReason`
   inside `ServiceMissing`), **When** it is mapped, **Then** the availability and reason match the row of the mapping
   table in FR-016, and the core types are unchanged.
5. **Given** the dashboard inventory fixture, **When** it is decoded, **Then** no row carries a location (path) and
   no row permits `test`, `browse`, `set-custom-path` or `reset-to-automatic`.
6. **Given** the totals fixture, **When** the totals are derived on both runtimes, **Then** they equal the expected
   available, attention and untested counts committed with it, computed by the rule of FR-018.

---

### User Story 4 - Preferences have one owner per field and patches fail predictably (Priority: P2)

A screen author reads one preferences snapshot and changes settings only through a scoped patch or reset. Each field
has exactly one owning scope (application, device or project), a documented default, and a documented meaning when
absent. An invalid scope, an unknown tool or a malformed patch is rejected with the same error code by both runtimes.

**Why this priority**: #75 (persistence) and the settings pages build on this shape; deterministic rejection is an
acceptance criterion of #73.

**Independent Test**: Validate every patch fixture (valid and invalid) on both sides and compare the result with the
expected outcome committed in the fixture.

**Acceptance Scenarios**:

1. **Given** a patch that sets a device-owned field under the project scope, **When** it is validated, **Then** it is
   rejected with `invalid-scope` on both runtimes.
2. **Given** a patch that sets an executable override for a tool id outside the known set, **When** it is validated,
   **Then** it is rejected with `unknown-tool`.
3. **Given** a patch that is not an object, has an unknown top-level key, sets and resets the same field, names a
   field that is not in the field ownership table, or carries a value of the wrong type, **When** it is validated,
   **Then** it is rejected with the error code the fixture names (`malformed-patch`, `unknown-field` or
   `invalid-value`, as FR-024 assigns them), the same on both runtimes.
4. **Given** a patch that resets one field of its scope, **When** it is validated, **Then** it is accepted on both
   runtimes; and **given** a snapshot fixture in which that field is absent from its scope, **When** it is decoded,
   **Then** the field is absent in the decoded snapshot (not filled in), and the default the field ownership table
   (FR-022) documents for it is the one the contract documentation names. Storing the reset and resolving the default
   at read time belong to #75.

---

### User Story 5 - Late answers are dropped, and every intent has a defined failure (Priority: P3)

A screen starts a tool test for path A, the user changes the draft to path B and starts another test, then the
answer for A arrives. The answer carries the request identity and project identity it was issued for, so the
consumer can tell it is stale and drop it. Every settings intent has a documented name, a documented split of who
fills which part of its payload, and a documented mapping from each failure to what the consumer receives.

**Why this priority**: #78's acceptance ("A cannot validate B") and #77's project switching depend on it; it is the
last piece 029 needs.

**Independent Test**: With the shell's logic tests, feed the late-result helper the documented sequences (late
answer after a newer request, answer for a project that is no longer open, answer with no matching request) and
check that each is dropped and the current one is kept; feed it project-independent answers (browse, application-
and device-scope patches) while a project is open and check that they are kept.

**Acceptance Scenarios**:

1. **Given** request A then request B for the same subject, **When** the answer for A arrives after B was issued,
   **Then** the answer for A is dropped and only B's answer can be applied.
2. **Given** an answer stamped with project P1 while project P2 is open, **When** it arrives, **Then** it is dropped.
3. **Given** an intent the resolved capabilities do not permit, **When** it is dispatched, **Then** the host is not
   called and the consumer receives the failure `capability-missing`.
4. **Given** a host member that throws, rejects or answers something that does not decode, **When** it is called
   through its guarded entry point, **Then** the consumer receives `host-failed` or `malformed-answer`
   respectively, and nothing escapes to the screen.
5. **Given** an answer that the late-result helper has accepted for request A, **When** a second answer with the
   same request identity A arrives, **Then** it is dropped as `stale`, and the first answer stays the applied one.
6. **Given** resolved capabilities that grant an entry point's capability and a host that does not provide the
   matching member, **When** the entry point is called, **Then** the host is not called and the consumer receives
   the failure `not-available`.
7. **Given** project P1 open and a `studio-tool-browse` request issued (project binding none), **When** its answer
   arrives with project identity none while P1 (or, after a switch, P2) is open, **Then** it is accepted: a
   project-independent answer is checked on request identity alone (FR-026).
8. **Given** project P1 open and an application-scope patch issued, **When** the patch is validated and its answer
   arrives, **Then** the patch carries no project identity and is not rejected as `invalid-scope`, and the answer
   (project identity none) is accepted.
9. **Given** no project open and a snapshot read issued (project binding none), **When** project P1 opens before the
   answer arrives, **Then** the answer is dropped as `stale`; **given** no project open when it is issued and when it
   answers, **Then** it is accepted (none equals none).
10. **Given** a host whose declared capabilities do not grant a request (for example a dashboard host asked to test
    a tool), **When** the request reaches it anyway, **Then** the host refuses it with `not-permitted` and the
    consumer receives `not-permitted` (FR-030).
11. **Given** a host whose declared capabilities lack `tools.edit-path`, **When** its snapshot carries a `device`
    scope or one of its observations carries a location, **Then** the consumer receives `malformed-answer`
    (FR-030).
12. **Given** project P2 open and a project-scope patch, **When** it is applied through its guarded entry point,
    **Then** the patch's project identity is the envelope's (P2), filled by the entry point; a caller cannot stamp
    the patch with another project (FR-027).
13. **Given** resolved capabilities that grant `settings.write` but not `tools.edit-path`, **When** a patch that sets
    or resets a `tools.<tool id>.customLocation` field is applied through its guarded entry point, **Then** the host
    is not called and the consumer receives `capability-missing`; a patch without such a field is passed to the host
    (FR-028, FR-030).

---

### Edge Cases

- A capability document that is `null`, an array, or has a wrong `schemaVersion`: treated as the empty set.
- A capability document from a newer host with extra capability names: unknown names ignored, known names honoured.
- A capability document with an extra field next to the list (not an extra name inside it): rejected like any
  unknown field (FR-005), so it resolves to the empty set (FR-010); a host that adds a field to the capability
  document makes a contract change (new schema version). A fixture pins this result.
- An inventory or snapshot with an unknown field: rejected (`malformed-answer` at the shell boundary), so a renamed
  field cannot pass silently.
- An inventory row with a tool id outside the known set: rejected with `unknown-tool`; adding a tool is a contract
  change (new schema version).
- An inventory with zero rows and no completed scan (`never`): the "empty" state, distinct from a scan that is
  running (`running`) or one that finished for some tools only (`partial`).
- A row whose availability is `unavailable` or `incompatible` but that has no reason, or a reason on an `available`
  row: rejected as `invalid-value` (both runtimes).
- A project-scope patch with no project identity: rejected as `invalid-scope` by patch validation (FR-024). The
  guarded apply entry point fills a project-scope patch's identity from the request envelope (FR-027), so a patch
  cannot be stamped with a project other than the envelope's. An answer stamped with the identity of a project that
  is not the open one is dropped as `stale` by the late-result helper (FR-026).
- An application- or device-scope patch sent while a project is open: the patch document carries no project
  identity (FR-024), its request is project-independent (FR-026), and it is neither rejected nor dropped because a
  project is open.
- An executable override that is an empty string or is relative: rejected as `invalid-value`. Any other string that
  meets the syntactic rule of FR-022 is taken as given, as one location: spaces are legitimate in paths
  (`C:\Program Files\Git\bin\git.exe` is valid), and a string such as `/usr/bin/git --version` is also a valid
  location by that rule (testing it later finds no such executable; validation does not try to detect arguments).
  Arguments cannot be expressed, because there is no field for arguments, environment or a command line (FR-012).
  Fixtures pin both strings as valid.
- Two answers for the same request identity: the first accepted answer settles the request and the second is
  dropped as `stale` (FR-026).
- Clock skew in last-check times: times are carried as given and only displayed; no logic compares them with the
  local clock.

## Requirements *(mandatory)*

### Functional Requirements

**Contract home and parity**

- **FR-001**: The vocabulary MUST live in a Studio-owned location under `contracts/` that is separate from the
  vendored `contracts/spec-kitty/` material, and no Studio document MUST extend, import or modify a vendored Mission
  Status schema.
- **FR-002**: Every document type in this vocabulary MUST have a Rust representation and a TypeScript
  representation that serialize to the same JSON, with field names in camelCase on the wire and a top-level
  `schemaVersion` (integer, `1` for this mission) on each top-level document (capabilities, inventory, snapshot,
  patch, intent payloads and results).
- **FR-003**: One committed fixture set MUST be read by both runtimes' tests. Each valid fixture MUST have a committed
  canonical form; each invalid fixture MUST name its expected error code. Both runtimes MUST decode, re-encode and
  validate every fixture to the same result.
- **FR-004**: The fixture set MUST include at least the named examples `desktop`, `dashboard`, `degraded`,
  `optional-only`, `no-capabilities` and `totals` (an inventory with at least one row in each total of FR-018,
  available, attention and untested, committed with its expected totals), plus invalid examples for
  `invalid-scope`, `unknown-tool`, `malformed-patch`, `unknown-field` and `invalid-value`. The valid inventory
  fixtures together MUST cover every availability of FR-015 (`untested`, `pending`, `available`, `unavailable`,
  `incompatible`) in at least one row each.
  *Amended after the tasks analysis by the operator's I1 decision, option (a), 2026-12-30: the earlier wording asked
  for one `totals` row in each of the five availabilities, which no valid inventory can hold (four known tools, at
  most one row per tool, FR-013, FR-018).*
- **FR-005**: Decoding MUST reject unknown fields in every object of the vocabulary, including the capability
  document, so a field renamed on one side fails. The one tolerance is for unknown capability *names* inside the
  capability list (FR-008); that is a value, not a field.
- **FR-006**: The parity tests MUST run without any external tool installed and without network, process spawning
  or reads outside the repository. A documented control (a renamed field in one runtime, a changed fixture value)
  MUST be shown failing.
- **FR-007**: Fixtures and fixture loaders MUST be reachable only through testing entry points (such as
  mission-shell's `./testing`); no public runtime entry point MUST import fixture data.

**Host capabilities**

- **FR-008**: A capability document MUST be a host-supplied list of capability names. The names of this version are:
  `settings.read`, `settings.write`, `tools.observe`, `tools.scan`, `tools.test`, `tools.browse`,
  `tools.edit-path`, `diagnostics.read`. Unknown names MUST be ignored by both runtimes; duplicates are allowed and
  mean the same as one.
- **FR-009**: The capability document MUST NOT name the host kind as an authority: a host kind label MAY be carried
  for display and diagnostics only. Permission comes only from the names: none of the decision functions of this
  contract (the "offer this action?" function of FR-017, the late-result helper of FR-026 and the guarded entry
  points of FR-010 and FR-028) takes the host kind label as an input.
- **FR-010**: `ShellHost` MUST gain an optional capabilities member. The shell MUST resolve it through one guarded
  entry point whose fallback is the empty set when the member is absent, throws, rejects or answers something that
  does not decode. The existing members, their fallbacks and their call sites MUST be unchanged.
- **FR-011**: The fixture set MUST contain the desktop set (all names of FR-008), the dashboard set
  (`settings.read`, `tools.observe`, `diagnostics.read` only) and the empty set, and a fixture host in the testing
  entry MUST be able to supply any of them.
- **FR-012**: The dashboard capability fixture (FR-011) MUST grant no write, test, browse, path edit or rescan
  capability; no capability name of FR-008 grants running a command line; and no document type of this vocabulary
  has a field for a command line, command arguments, environment variables or a shell string.

**Tool observations**

- **FR-013**: The known tool ids MUST be exactly `git`, `spec-kitty`, `mission-status` and `specify`. Each has a
  fixed kind, a fixed requirement and a fixed purpose key, documented in this table and in the contract
  documentation:

  | Tool id | Kind | Requirement | Purpose key |
  |---|---|---|---|
  | `git` | `cli` | `optional` | `version-control` |
  | `spec-kitty` | `cli` | `required` | `mission-workflow` |
  | `mission-status` | `service` | `required` | `mission-status` |
  | `specify` | `cli` | `optional` | `spec-kit` |
- **FR-014**: A tool observation MUST carry, as separate fields: tool id, purpose (the fixed key of FR-013, not
  free text), kind, requirement, source (`automatic` with how it was found: `search-path`, `environment` or
  `default-location`; or `custom`), optional detected version, optional required version, availability, reason,
  optional last-check time (RFC 3339, UTC), optional location, and permitted actions.
- **FR-015**: Availability MUST be one of `untested`, `pending`, `available`, `unavailable`, `incompatible`. Reason
  MUST be one of `not-found`, `permission-denied`, `cannot-execute`, `crashing`, `contract-mismatch`, or absent.
  Reason MUST be present exactly when availability is `unavailable` or `incompatible`, and `contract-mismatch` MUST
  occur exactly with `incompatible`. `untested` MUST have no last-check time.
- **FR-016**: The Rust side MUST provide a mapping from the core's existing health (a `CoreStatus`: its
  `SupervisionState` and its `DegradedReason`) into the availability and reason of the `mission-status` observation,
  without changing `SupervisionState`, `DegradedReason`, `ServiceMissing`, `MissingReason` or their meaning. The
  mapping MUST be total over every combination, as this table gives it (the first matching row wins):

  | `DegradedReason` | `SupervisionState` | Availability | Reason |
  |---|---|---|---|
  | `ServiceMissing` with reason `MissingReason::NotFound` | any | `unavailable` | `not-found` |
  | `ServiceMissing` with reason `MissingReason::CannotExecute` | any | `unavailable` | `cannot-execute` |
  | `ServiceMissing` with reason `MissingReason::Crashing` | any | `unavailable` | `crashing` |
  | `ContractMismatch` | any | `incompatible` | `contract-mismatch` |
  | `None` | `Ready` | `available` | absent |
  | `None` | `Starting`, `Crashed` or `Backoff` | `pending` | absent |
  | `None` | `Stopped` | `untested` | absent |

  The `None` rows keep the core's meaning: the core treats starting, crashed and backing-off without a reason as
  still connecting (the supervisor is retrying and has not declared the service missing), so they are `pending`; a
  stop without a reason is a host stop that says nothing about the service, so it is `untested`. A combination the
  core never publishes (for example `Ready` with a reason) still maps by its reason. The core status carries no
  time, so the mapping leaves the last-check time absent; source, versions, location and permitted actions are not
  produced by the mapping and are supplied by whoever builds the row. A future core variant is a contract change and
  needs a row in this table. `permission-denied` has no core source yet and is reachable only through fixtures and
  future discovery (#76).
- **FR-017**: Permitted actions MUST be a list drawn from `test`, `browse`, `set-custom-path`,
  `reset-to-automatic`, `open-setup-guidance`, `open-diagnostics`. The first four are mutating or probing actions.
  A consumer MUST offer an action only when the row lists it AND the resolved capabilities grant it (`test` needs
  `tools.test`; `browse` needs `tools.browse`; `set-custom-path` and `reset-to-automatic` need `tools.edit-path`
  and `settings.write`; the two navigation actions need no capability). Both runtimes MUST provide the same
  function for this decision.
- **FR-018**: A tool inventory MUST carry a scan state (`never`, `running`, `partial`, `complete`), an optional last
  completed scan time, and one row per known tool at most; an inventory with two rows for the same tool id is
  rejected as `invalid-value` (a fixture pins this). The inventory carries no request or project identity of its
  own: the result document around it carries them (FR-029), so the two cannot disagree. Totals (available,
  attention, untested) MUST be derived from the rows on both runtimes, never carried as separate fields, by this
  rule: each row counts in exactly one
  total, by its availability alone (requirement does not matter): `available` → available; `unavailable` or
  `incompatible` → attention; `untested` or `pending` → untested. The three totals therefore add up to the number of
  rows. (This matches the viewing impact of FR-019: `none`, `reduced`/`blocked`, `unknown`.)
- **FR-019**: Both runtimes MUST provide the same derived viewing impact per row: `available` → `none`; `untested`
  or `pending` → `unknown`; `unavailable` or `incompatible` on an `optional` tool → `reduced`; on a `required` tool
  → `blocked`.
- **FR-020**: Dashboard fixtures MUST contain no location and no mutating or probing action, and a test MUST check
  this for every fixture marked as a dashboard example.

**Preferences**

- **FR-021**: The preferences snapshot MUST hold the stored values per scope: `application`, `device`, and
  `project` (for the open project, with its project identity, or none when no project is open). A field absent from
  its scope means "not set": the documented default applies. The snapshot MUST NOT carry resolved effective values;
  resolution and persistence belong to #75.
- **FR-022**: Each field MUST have exactly one owning scope, a type, and a default, listed in a field ownership table
  in the contract documentation. This mission's fields are: application `appearance.theme` (`system` | `light` |
  `dark`, default `system`), `appearance.density` (`comfortable` | `compact`, default `comfortable`),
  `appearance.reducedMotion` (`system` | `reduce`, default `system`), `startup.open` (`projects` | `last-project`,
  default `projects`); device `tools.<tool id>.customLocation` (absolute location, default absent = automatic);
  project `provider` (`automatic` | `spec-kitty` | `spec-kit`, default `automatic`), `dashboard.widgets` (ordered
  list of `{ id, visible }` with opaque widget ids, default absent = host default layout; a list that names the
  same widget id twice is `invalid-value`, pinned by a fixture).
  "Absolute location" is a syntactic rule, the same on every runtime and platform and never delegated to a platform
  path check: a non-empty string that starts with `/` (POSIX root), with a drive letter followed by `:\` or `:/`
  (Windows drive), or with `\\` followed by a server and share name (Windows UNC). Anything else, including `C:git`,
  `./git` and `git`, is `invalid-value`. The fixture set MUST include one valid fixture for each of the three forms
  and invalid fixtures for a relative and a drive-relative location.
- **FR-023**: An executable override MUST be device-owned only. No project-scope field MUST be able to name an
  executable or a location to run.
- **FR-024**: A patch MUST name one scope, the project identity when and only when the scope is `project`, a set of
  field values to store and a list of fields to reset. Validation MUST fail with exactly one deterministic error
  code, checked in this order: `malformed-patch` (not an object, wrong `schemaVersion`, missing or non-string scope, a top-level
  key other than the schema version, scope, project identity, set and reset keys, a `set` that is not an object, a
  `reset` that is not a list of strings, a field both set and reset, empty patch), `invalid-scope` (unknown scope, a
  field owned by another scope, project identity missing or present when it must not be), `unknown-tool` (a
  `tools.<tool id>.…` field whose tool id is not in FR-013), `unknown-field` (a field name inside `set` or `reset`
  that matches no row of the field ownership table, such as `appearance.colour` or `tools.git.arguments`), `invalid-value`. Ownership is decided by the field's pattern, so
  `tools.<any id>.customLocation` is device-owned whatever the id. Both runtimes MUST produce the same code for
  every invalid fixture. The fixture set MUST pin at least: an unknown top-level key → `malformed-patch`;
  `tools.<unknown id>.customLocation` under the project scope → `invalid-scope`; the same field under the device
  scope → `unknown-tool`; `tools.git.arguments` under the device scope → `unknown-field`; a `set` that is an array
  → `malformed-patch`; a `reset` that holds a number → `malformed-patch`.

**Identity, intents and failures**

- **FR-025**: A project identity MUST be an opaque, non-empty string supplied by the host; a request identity MUST
  be an opaque, non-empty string issued by the shell for each host request. Every host request MUST carry a
  **request envelope**, separate from its payload (and so separate from the patch document of FR-024): the request
  identity and the request's project binding, which is either the project identity of the project open when the
  shell issued the request, or none. The result (FR-029) MUST echo both unchanged.
- **FR-026**: Each guarded entry point's request is either project-bound or project-independent, as this table
  gives it, together with its late-result subject (the subject name plus its target, if any):

  | Entry point | Intent (FR-027) | Subject | Project binding |
  |---|---|---|---|
  | Read the snapshot | none | `settings.read`, no target | project-bound |
  | Read the inventory | none | `tools.observe`, no target | project-bound |
  | Apply a patch, scope `project` | `studio-settings-patch` | `studio-settings-patch` + `project` | project-bound |
  | Apply a patch, scope `application` or `device` | `studio-settings-patch` | `studio-settings-patch` + the scope | project-independent |
  | Test a tool | `studio-tool-test` | `studio-tool-test` + the tool id | project-bound |
  | Browse for an executable | `studio-tool-browse` | `studio-tool-browse` + the tool id | project-independent |
  | Rescan | `studio-tools-rescan` | `studio-tools-rescan`, no target | project-bound |

  For a project-bound request the shell sets the project binding to the open project's identity, or none when no
  project is open; for a project-independent request it is always none. The shell MUST provide one late-result
  helper that records, per subject, the latest request identity and the project binding it was issued with, and
  given the current project identity accepts an answer only when all of these hold: (1) its request identity is the
  latest for its subject; (2) that request is not yet settled; (3) its project identity equals the recorded project
  binding (none equals none); (4) for a project-bound request, the recorded project binding equals the current
  project identity (none equals none). A project-independent answer is therefore checked on request identity alone
  and is not dropped because a project is open, opened or switched. Any other answer is dropped as `stale`.
  Accepting an answer settles its request: any later answer with the same request identity is dropped as `stale`.
- **FR-027**: The contract documentation MUST name these screen intents, each with its payload, the part the screen
  fills, the part the shell fills, the capability it needs, its late-result subject and project binding (FR-026)
  and its failure mapping: `studio-settings-patch` (screen: scope, set, reset; shell: the request envelope, and, only
  when the scope is `project`, the patch's own project identity, set to the same open project as the envelope;
  needs `settings.write`, and also `tools.edit-path` when the patch sets or resets a `customLocation` field; the guarded apply entry point takes the patch without its project identity and fills it
  from the envelope, so the two cannot differ), `studio-tool-test` (screen: tool id, candidate `automatic` or `custom` with a location;
  shell: the request envelope; needs `tools.test`), `studio-tool-browse` (screen: tool id; shell: the request
  envelope, whose project binding is none; needs `tools.browse`; may answer `cancelled`), `studio-tools-rescan` (no
  screen payload; shell: the request envelope; needs `tools.scan`), `studio-open-setup-guidance` and
  `studio-open-diagnostics` (screen: optional tool id; no capability; navigation only: no host request, so no
  request envelope, no answer and no late-result subject). These are new event names, so they use the `studio-`
  prefix of constitution VI; the existing `sk-` events are left for the rename PR. None of these names is used by an
  existing event or element.
- **FR-028**: `ShellHost` MUST gain optional members for reading the snapshot, applying a patch, reading the tool
  inventory, testing a tool, browsing for an executable and rescanning, each with a guarded entry point in the
  shell. Each entry point needs one capability and answers, on success, one value type:

  | Entry point | Capability | Success value |
  |---|---|---|
  | Read the snapshot | `settings.read` | a preferences snapshot (FR-021) |
  | Apply a patch | `settings.write`; also `tools.edit-path` for a patch that sets or resets a `customLocation` field | no value (the consumer reads the snapshot again) |
  | Read the inventory | `tools.observe` | a tool inventory (FR-018) |
  | Test a tool | `tools.test` | one tool observation (FR-014) for the tested tool and candidate |
  | Browse for an executable | `tools.browse` | one absolute location (FR-022), or the failure `cancelled` |
  | Rescan | `tools.scan` | a tool inventory (FR-018) |

  An entry point first checks the capability (FR-030: not granted → `capability-missing`), then the member: when
  the capability is granted but the host does not provide the member, it MUST NOT call anything and MUST answer the
  failure `not-available`. The apply entry point then validates the patch (FR-024) and, when the patch sets or
  resets a `tools.<tool id>.customLocation` field and the resolved capabilities lack `tools.edit-path`, MUST NOT call
  the host and MUST answer `capability-missing`. A success value of the wrong type for its entry point is `malformed-answer`. This mission
  defines and tests the members and their guarded entry points only; it does not map intents to them (mission 029)
  or implement them in a host (missions 016 and 017).
- **FR-029**: Every answer to a host request MUST be a result document carrying the request envelope of FR-025
  (request identity and project identity or none, echoed unchanged) and either a success, with the value FR-028
  names for its entry point, or a failure code from: `capability-missing`, `not-available`, `host-failed`,
  `malformed-answer`, `cancelled`, `stale`, `not-permitted`, or a patch validation code of FR-024.
  `capability-missing` means the resolved capabilities do not grant the entry point; `not-available` means they do
  but the host lacks the member; `not-permitted` means the host itself refused a request its declared capabilities
  do not grant (FR-030).
  `stale` is never shown to a user; it is the code under which the late-result helper drops an answer.
- **FR-030**: When the resolved capabilities do not grant the capability of an intent or of a guarded entry point
  (FR-027, FR-028), the shell's guarded entry point MUST NOT call the host and MUST answer `capability-missing`;
  the same holds for the apply entry point when the patch sets or resets a `tools.<tool id>.customLocation` field
  and the resolved capabilities lack `tools.edit-path`.
  The shell's check is advisory: in dashboard mode the shell is browser code, so every host MUST itself refuse any
  request that its own declared capabilities do not grant, answering `not-permitted` without acting. In particular a
  host without `settings.write` never stores a patch, a host without `tools.edit-path` never stores a patch that sets
  or resets a `tools.<tool id>.customLocation` field, and a host without `tools.test`, `tools.browse` or
  `tools.scan` never starts a test, a browse or a scan. A host whose declared capabilities lack `tools.edit-path`
  MUST omit the snapshot's `device` scope and the location of every observation it sends; the shell's guarded entry
  point answers `malformed-answer` for an answer that breaks this rule. Fixtures pin `not-permitted` and both
  location cases on both runtimes.

**Consumer fit**

- **FR-031**: The spec's "Consumer surface for mission 029" section MUST stay true of the delivered contract: every
  member, field and intent it lists exists, so mission 029 can build #77 and #78 without adding to the contract.

### Key Entities

- **Capability document**: what a host can do, as a list of capability names; optional display label for the host
  kind. Empty when absent.
- **Tool observation**: one tool's identity, kind, requirement, source, versions, availability, reason, last check,
  optional location and permitted actions.
- **Tool inventory**: the rows for the known tools (at most one per tool), with scan state and last completed scan;
  its request and project identity are carried by the result around it.
- **Preferences snapshot**: stored values per scope (application, device, open project), with absent meaning "use
  the default".
- **Preferences patch**: one scope's set and reset lists, plus project identity for the project scope only.
- **Request envelope**: the request identity and the project binding (open project identity, or none) that the
  shell attaches to every host request, beside its payload; project-bound or project-independent per FR-026.
- **Result**: the echoed request envelope and either a success value (typed per entry point, FR-028) or a failure
  code.
- **Intent**: a named screen event with a payload split between screen-filled and shell-filled parts.

## Consumer surface for mission 029

What #77 and #78 can rely on once this mission lands (each item is an FR above):

| Need in 029 | Provided by |
|---|---|
| Mount settings actions by host (#77) | Capability names and the guarded capabilities entry point with the empty-set fallback (FR-008, FR-010) |
| Hide edit, browse and test controls in dashboard mode (#78) | Dashboard capability set, per-row permitted actions, and the shared "offer this action?" function (FR-011, FR-017) |
| Rows for Git, Spec Kitty CLI, Mission Status, Spec Kit CLI with role, version, status, totals, last scan (#78) | Tool observation, inventory, derived totals (FR-013 to FR-018) |
| Empty, pending, partial, permission-denied and untested states (#78) | Scan state `never`/`running`/`partial`, availability `pending`/`untested`, reason `permission-denied` (FR-015, FR-018) |
| Missing service vs incompatible CLI vs optional CLI; why viewing is or is not affected (#78) | Kind, requirement, availability, reason, derived viewing impact (FR-013, FR-015, FR-019) |
| Automatic vs custom path, apply, reset to automatic, affected scope (#78) | Source field, device-owned `tools.<id>.customLocation`, patch and reset with scope (FR-014, FR-022 to FR-024) |
| Test connection, browse, stale results ("A cannot validate B") (#78) | `studio-tool-test`, `studio-tool-browse`, the request envelope with project binding, typed results, late-result helper (FR-025 to FR-029) |
| Links to setup guidance and Diagnostics (#78) | `studio-open-setup-guidance`, `studio-open-diagnostics` and the navigation actions (FR-017, FR-027) |
| Fixture stories for both hosts | Desktop, dashboard, degraded, optional-only, no-capabilities and totals fixtures through the testing entry (FR-004, FR-007, FR-011) |

Settings destinations, route parsing, sidebar and screens remain mission 029's.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of committed fixtures (at least the six named valid examples and five invalid examples) give the
  same decode, canonical form and validation result in both runtimes.
- **SC-002**: The two documented controls (one renamed field, one changed fixture value) each make at least one
  parity test fail, and the failure output names the fixture and the field.
- **SC-003**: An existing host with no capabilities member mounts a mission with no change in behaviour: every
  pre-existing shell test passes unchanged.
- **SC-004**: 0 dashboard fixtures contain a location or a mutating or probing action.
- **SC-005**: The focused test commands pass on a machine with none of the four tools installed and no network.
- **SC-006**: Every row of the "Consumer surface for mission 029" table maps to delivered contract surface that at
  least one named test of this mission exercises (the plan names the test per row, and the run shows each passing).
  Whether mission 029 indeed needs no contract addition is confirmed later, when its spec is written, and is not a
  check of this mission.

## Assumptions

- The Rust types live in `crates/studio-core` (a module for the settings vocabulary) unless the plan shows a new
  owning crate is better; a new crate would join `cargo fmt --check`, `cargo clippy -D warnings` and `cargo test`.
- The TypeScript types that screens consume live with the existing contract types in
  `packages/mission-ui/src/contract/`; the `ShellHost` members are declared in
  `packages/mission-shell/src/core/host.ts`, and the plan places their guarded entry points in the shell. Whether the TypeScript types are generated from a schema or written by
  hand and pinned by parity tests is a plan decision; either way the fixtures are the single source the tests share.
- Requirement per tool (FR-013) follows #78 and the design notes: a missing `specify` means file-only reading
  (optional); Mission Status is the required service; Spec Kitty CLI is required; Git is optional for viewing.
- Each preferences field has one owning scope in this version; application defaults overridden per checkout (SET-05)
  can be added later by #75 as a new schema version.
- Widget ids in `dashboard.widgets` are opaque in this mission; the dashboard layout work defines them.
- The capability `diagnostics.read` is defined now for its consumer, the Diagnostics screen (#81, out of scope). In
  this mission it is only decoded and carried in the capability fixtures; the navigation intent
  `studio-open-diagnostics` deliberately needs no capability, because opening the Diagnostics destination is not
  reading diagnostics data.
- Mission-shell's browser-mode test project is dormant (#69); this mission's TypeScript tests are logic tests, and
  the run reports which suites actually ran.
- Hosts 016 and 017 (PR #127, PR #128) are designed but not built; nothing here depends on Tauri or axum, and either
  host can adopt the capability list unchanged.

## Out of Scope

- Settings screens, destinations, routing and sidebar (#77, #78, mission 029).
- Persisting preferences or resolving effective values (#75).
- Discovering tools or spawning processes (#76).
- Implementing the new `ShellHost` members in any host, and any Tauri or axum code (#79, #80, #20, #21, missions 016
  and 017).
- Diagnostics screen (#81); turning on the browser test project (#69).
- Any edit to `contracts/spec-kitty/` or other vendored Mission Status material.
