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

**Independent Test**: Decode the desktop, dashboard, degraded and optional-only inventory fixtures on both sides and
check each row's fields; run the Rust mapping from every `MissingReason` and `DegradedReason` variant and compare
with the documented table.

**Acceptance Scenarios**:

1. **Given** the degraded fixture, **When** it is decoded, **Then** the Mission Status row is a required service that
   is unavailable with reason `not-found`, and a separate row is incompatible with reason `contract-mismatch`; the
   two are never the same state.
2. **Given** a tool that has never been checked, **When** it is observed, **Then** its availability is `untested` and
   it has no last-check time; it is never reported as `available`.
3. **Given** the optional-only fixture, **When** it is decoded, **Then** every required tool is available, at least
   one optional CLI is unavailable, and the derived viewing impact for that row is `reduced`, not `blocked`.
4. **Given** each `MissingReason` and `DegradedReason` variant of the core, **When** it is mapped, **Then** the
   result matches the mapping table in FR-016, and the core types are unchanged.
5. **Given** the dashboard inventory fixture, **When** it is decoded, **Then** no row carries a location (path) and
   no row permits `test`, `browse`, `set-custom-path` or `reset-to-automatic`.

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
3. **Given** a patch that is not an object, has an unknown key, sets and resets the same field, or carries a value of
   the wrong type, **When** it is validated, **Then** it is rejected with the error code the fixture names
   (`malformed-patch`, `unknown-field` or `invalid-value`), the same on both runtimes.
4. **Given** a reset of a field, **When** the snapshot is read afterwards by a consumer, **Then** the field is absent
   in its scope and the documented default applies.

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
check that each is dropped and the current one is kept.

**Acceptance Scenarios**:

1. **Given** request A then request B for the same subject, **When** the answer for A arrives after B was issued,
   **Then** the answer for A is dropped and only B's answer can be applied.
2. **Given** an answer stamped with project P1 while project P2 is open, **When** it arrives, **Then** it is dropped.
3. **Given** an intent the resolved capabilities do not permit, **When** it is dispatched, **Then** the host is not
   called and the consumer receives the failure `capability-missing`.
4. **Given** a host member that throws, rejects or answers something that does not decode, **When** it is called
   through its guarded entry point, **Then** the consumer receives `host-failed` or `malformed-answer`
   respectively, and nothing escapes to the screen.

---

### Edge Cases

- A capability document that is `null`, an array, or has a wrong `schemaVersion`: treated as the empty set.
- A capability document from a newer host with extra capability names: unknown names ignored, known names honoured.
- An inventory or snapshot with an unknown field: rejected (`malformed-answer` at the shell boundary), so a renamed
  field cannot pass silently.
- An inventory row with a tool id outside the known set: rejected with `unknown-tool`; adding a tool is a contract
  change (new schema version).
- An inventory with zero rows and no completed scan (`never`): the "empty" state, distinct from a scan that is
  running (`running`) or one that finished for some tools only (`partial`).
- A row whose availability is `unavailable` or `incompatible` but that has no reason, or a reason on an `available`
  row: rejected as `invalid-value` (both runtimes).
- A project-scope patch with no project identity, or with the identity of a project that is not the open one:
  rejected (`invalid-scope`, or dropped as stale at the shell boundary).
- An executable override that is an empty string, carries arguments, or is relative: rejected as `invalid-value`.
  Only an absolute location is expressible; there is no field for arguments, environment or a command line.
- Two answers for the same request identity: the second is dropped.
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
  `optional-only` and `no-capabilities`, plus invalid examples for `invalid-scope`, `unknown-tool`,
  `malformed-patch`, `unknown-field` and `invalid-value`.
- **FR-005**: Decoding MUST reject unknown fields in every object of the vocabulary except the capability list
  (FR-008), so a field renamed on one side fails.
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
  for display and diagnostics only, and no consumer MUST branch on it. Permission comes only from the names.
- **FR-010**: `ShellHost` MUST gain an optional capabilities member. The shell MUST resolve it through one guarded
  entry point whose fallback is the empty set when the member is absent, throws, rejects or answers something that
  does not decode. The existing members, their fallbacks and their call sites MUST be unchanged.
- **FR-011**: The fixture set MUST contain the desktop set (all names of FR-008), the dashboard set
  (`settings.read`, `tools.observe`, `diagnostics.read` only) and the empty set, and a fixture host in the testing
  entry MUST be able to supply any of them.
- **FR-012**: The contract MUST NOT be able to express a dashboard write or an arbitrary command: no capability
  grants running a command line, and no document carries command arguments, environment variables or a shell
  string.

**Tool observations**

- **FR-013**: The known tool ids MUST be exactly `git`, `spec-kitty`, `mission-status` and `specify`. Each has a
  fixed kind (`service` for `mission-status`, `cli` for the others) and a fixed requirement (`required` for
  `mission-status` and `spec-kitty`, `optional` for `git` and `specify`), documented in a table.
- **FR-014**: A tool observation MUST carry, as separate fields: tool id, purpose (a short fixed key per tool, not
  free text), kind, requirement, source (`automatic` with how it was found: `search-path`, `environment` or
  `default-location`; or `custom`), optional detected version, optional required version, availability, reason,
  optional last-check time (RFC 3339, UTC), optional location, and permitted actions.
- **FR-015**: Availability MUST be one of `untested`, `pending`, `available`, `unavailable`, `incompatible`. Reason
  MUST be one of `not-found`, `permission-denied`, `cannot-execute`, `crashing`, `contract-mismatch`, or absent.
  Reason MUST be present exactly when availability is `unavailable` or `incompatible`, and `contract-mismatch` MUST
  occur exactly with `incompatible`. `untested` MUST have no last-check time.
- **FR-016**: The Rust side MUST provide a mapping from the core's existing health into an observation, without
  changing `MissingReason`, `DegradedReason` or their meaning: `MissingReason::NotFound` → `unavailable` /
  `not-found`; `MissingReason::CannotExecute` → `unavailable` / `cannot-execute`; `MissingReason::Crashing` →
  `unavailable` / `crashing`; `DegradedReason::ContractMismatch` → `incompatible` / `contract-mismatch`;
  `DegradedReason::None` with a running service → `available`. `permission-denied` has no core source yet and is
  reachable only through fixtures and future discovery (#76).
- **FR-017**: Permitted actions MUST be a list drawn from `test`, `browse`, `set-custom-path`,
  `reset-to-automatic`, `open-setup-guidance`, `open-diagnostics`. The first four are mutating or probing actions.
  A consumer MUST offer an action only when the row lists it AND the resolved capabilities grant it (`test` needs
  `tools.test`; `browse` needs `tools.browse`; `set-custom-path` and `reset-to-automatic` need `tools.edit-path`
  and `settings.write`; the two navigation actions need no capability). Both runtimes MUST provide the same
  function for this decision.
- **FR-018**: A tool inventory MUST carry the project identity it describes (or none, for application-level tools),
  the request identity it answers, a scan state (`never`, `running`, `partial`, `complete`), an optional last
  completed scan time, and one row per known tool at most. Totals (available, attention, untested) MUST be derived
  from the rows by one documented rule on both runtimes, never carried as separate fields.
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
  list of `{ id, visible }` with opaque widget ids, default absent = host default layout).
- **FR-023**: An executable override MUST be device-owned only. No project-scope field MUST be able to name an
  executable or a location to run.
- **FR-024**: A patch MUST name one scope, the project identity when and only when the scope is `project`, a set of
  field values to store and a list of fields to reset. Validation MUST fail with exactly one deterministic error
  code, checked in this order: `malformed-patch` (not an object, wrong `schemaVersion`, missing scope, a field both
  set and reset, empty patch), `invalid-scope` (unknown scope, a field owned by another scope, project identity
  missing or present when it must not be), `unknown-tool`, `unknown-field`, `invalid-value`. Both runtimes MUST
  produce the same code for every invalid fixture.

**Identity, intents and failures**

- **FR-025**: A project identity MUST be an opaque, non-empty string supplied by the host; a request identity MUST
  be an opaque, non-empty string issued by the shell for each host request and echoed unchanged in the answer.
- **FR-026**: The shell MUST provide one late-result helper that, given the current project identity and the latest
  request identity per subject, accepts an answer only when both match and drops it otherwise. A subject is the
  intent name plus its target (for tool intents, the tool id).
- **FR-027**: The contract documentation MUST name these screen intents, each with its payload, the part the screen
  fills, the part the shell fills, the capability it needs and its failure mapping: `sk-settings-patch` (screen:
  scope, set, reset; shell: project identity, request identity; needs `settings.write`), `sk-tool-test` (screen:
  tool id, candidate `automatic` or `custom` with a location; shell: request and project identity; needs
  `tools.test`), `sk-tool-browse` (screen: tool id; shell: request identity; needs `tools.browse`; may answer
  `cancelled`), `sk-tools-rescan` (no screen payload; shell: request and project identity; needs `tools.scan`),
  `sk-open-setup-guidance` and `sk-open-diagnostics` (screen: optional tool id; no capability; navigation only).
  Intent names follow the existing `sk-` convention and do not collide with existing intents.
- **FR-028**: `ShellHost` MUST gain optional members for reading the snapshot, applying a patch, reading the tool
  inventory, testing a tool, browsing for an executable and rescanning, each with a guarded entry point in the
  shell's host module and the fallback "not available" when absent. This mission defines and tests the members and
  their guarded entry points only; it does not map intents to them (mission 029) or implement them in a host
  (missions 016 and 017).
- **FR-029**: Every answer to a host request MUST be a result document carrying the request identity, the project
  identity (or none) and either a value or a failure code from: `capability-missing`, `host-failed`,
  `malformed-answer`, `cancelled`, `stale`, or a patch validation code of FR-024. `stale` is never shown to a user;
  it is the code under which the late-result helper drops an answer.
- **FR-030**: When the resolved capabilities do not grant an intent's capability, the shell's guarded entry point
  MUST NOT call the host and MUST answer `capability-missing`.

**Consumer fit**

- **FR-031**: The spec's "Consumer surface for mission 029" section MUST stay true of the delivered contract: every
  member, field and intent it lists exists, so mission 029 can build #77 and #78 without adding to the contract.

### Key Entities

- **Capability document**: what a host can do, as a list of capability names; optional display label for the host
  kind. Empty when absent.
- **Tool observation**: one tool's identity, kind, requirement, source, versions, availability, reason, last check,
  optional location and permitted actions.
- **Tool inventory**: the rows for the known tools, with scan state, last completed scan, and the project and request
  identity it answers.
- **Preferences snapshot**: stored values per scope (application, device, open project), with absent meaning "use
  the default".
- **Preferences patch**: one scope's set and reset lists, plus project identity for the project scope.
- **Result**: request identity, project identity and a value or a failure code.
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
| Test connection, browse, stale results ("A cannot validate B") (#78) | `sk-tool-test`, `sk-tool-browse`, request and project identity, late-result helper (FR-025 to FR-027) |
| Links to setup guidance and Diagnostics (#78) | `sk-open-setup-guidance`, `sk-open-diagnostics` and the navigation actions (FR-017, FR-027) |
| Fixture stories for both hosts | Desktop, dashboard, degraded, optional-only and no-capabilities fixtures through the testing entry (FR-004, FR-007, FR-011) |

Settings destinations, route parsing, sidebar and screens remain mission 029's.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of committed fixtures (at least the five named valid examples and five invalid examples) give the
  same decode, canonical form and validation result in both runtimes.
- **SC-002**: The two documented controls (one renamed field, one changed fixture value) each make at least one
  parity test fail, and the failure output names the fixture and the field.
- **SC-003**: An existing host with no capabilities member mounts a mission with no change in behaviour: every
  pre-existing shell test passes unchanged.
- **SC-004**: 0 dashboard fixtures contain a location or a mutating or probing action.
- **SC-005**: The focused test commands pass on a machine with none of the four tools installed and no network.
- **SC-006**: Every row of the "Consumer surface for mission 029" table maps to delivered, tested contract surface;
  mission 029 needs no contract addition to start (checked when its spec is written).

## Assumptions

- The Rust types live in `crates/studio-core` (a module for the settings vocabulary) unless the plan shows a new
  owning crate is better; a new crate would join `cargo fmt --check`, `cargo clippy -D warnings` and `cargo test`.
- The TypeScript types that screens consume live with the existing contract types in
  `packages/mission-ui/src/contract/`; the `ShellHost` members and guarded entry points live in
  `packages/mission-shell/src/core/host.ts`. Whether the TypeScript types are generated from a schema or written by
  hand and pinned by parity tests is a plan decision; either way the fixtures are the single source the tests share.
- Requirement per tool (FR-013) follows #78 and the design notes: a missing `specify` means file-only reading
  (optional); Mission Status is the required service; Spec Kitty CLI is required; Git is optional for viewing.
- Each preferences field has one owning scope in this version; application defaults overridden per checkout (SET-05)
  can be added later by #75 as a new schema version.
- Widget ids in `dashboard.widgets` are opaque in this mission; the dashboard layout work defines them.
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
